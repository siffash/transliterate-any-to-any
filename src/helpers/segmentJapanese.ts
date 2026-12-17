import type { KuromojiToken } from "kuroshiro-analyzer-kuromoji";
import { getKuromojiAnalyzer } from "helpers/getKuroshiro";
import { isJaUnit } from "helpers/jaUnits";

type LatticeNode = { name: number; type: string; length: number };
type Tokenizer = {
  tokenize(text: string): KuromojiToken[];
  getLattice(text: string): { nodes_end_at: (LatticeNode[] | undefined)[] };
  viterbi_searcher: { search(lattice: unknown): LatticeNode[] };
  token_info_dictionary: { getFeatures(name: number): string | null };
  formatter: {
    formatEntry(name: number, position: number, type: string, features: string[]): KuromojiToken;
  };
};

const COPULAS = new Set(["だ", "です"]);
const VERB_ENDINGS = new Set(["て", "で", "ば", "ちゃ", "じゃ"]);

const joinsPrevious = (token: KuromojiToken) =>
  (token.pos === "助動詞" && !COPULAS.has(token.basic_form)) ||
  (token.pos === "助詞" &&
    token.pos_detail_1 === "接続助詞" &&
    VERB_ENDINGS.has(token.surface_form)) ||
  (token.pos === "動詞" && token.pos_detail_1 === "接尾");

const sameReading = (a: string, b: string) =>
  a.replaceAll("ニッポン", "ニホン") === b.replaceAll("ニッポン", "ニホン");

const INFIXES: Record<string, string> = { ー: "ー", ノ: "ノ", ヶ: "が", の: "の" };
const READ_ALONE = "国";
const SUFFIXES = new Set("岳川山島湖");
const JOINED_SUFFIXES = new Set("道");
const WHOLE_KINDS = new Set(["地域", "一般"]);
const CANNOT_START = /^[んンっッゃゅょャュョぁぃぅぇぉァィゥェォ]/u;

const isInfix = (token: KuromojiToken, next?: KuromojiToken) =>
  Object.hasOwn(INFIXES, token.surface_form) &&
  (token.pos === "記号" || token.pos_detail_1 === "連体化" || !token.reading) &&
  (token.surface_form === "ー" ||
    (next?.pos !== "記号" && /^\p{L}/u.test(next?.surface_form ?? "")));

const isGivenName = (token?: KuromojiToken): token is KuromojiToken =>
  token?.pos_detail_2 === "人名" && token.pos_detail_3 === "名";

const isGivenNamePart = (token: KuromojiToken, previous?: KuromojiToken) =>
  isGivenName(token) &&
  isGivenName(previous) &&
  Math.min([...token.surface_form].length, [...previous.surface_form].length) === 1;

const isOrganization = (features: string) => /^[^,]*,名詞,固有名詞,組織,/.test(features);

const readAlone = (tokenizer: Tokenizer, token: KuromojiToken) =>
  tokenizer
    .tokenize(token.surface_form)
    .map(part => part.reading ?? "")
    .join("");

const readsInContext = (token: KuromojiToken) =>
  token.surface_form !== READ_ALONE &&
  !(token.pos_detail_2 === "地域" && token.pos_detail_3 === "国") &&
  (!SUFFIXES.has(token.surface_form) || token.pos_detail_1 === "接尾");

const splitCompound = (tokenizer: Tokenizer, token: KuromojiToken): KuromojiToken[] => {
  const { surface_form: word, reading } = token;
  if (
    [...word].length < 4 ||
    !reading ||
    !/\p{scx=Han}/u.test(word) ||
    (WHOLE_KINDS.has(token.pos_detail_2) && /\p{sc=Hiragana}/u.test(word))
  )
    return [token];
  const split = (skipOrganizations: boolean) => {
    const lattice = tokenizer.getLattice(word);
    lattice.nodes_end_at = lattice.nodes_end_at.map(nodes =>
      nodes?.filter(
        node =>
          !(
            node.type === "KNOWN" &&
            (node.length >= word.length ||
              (skipOrganizations &&
                isOrganization(tokenizer.token_info_dictionary.getFeatures(node.name) ?? "")))
          ),
      ),
    );
    const parts = tokenizer.viterbi_searcher.search(lattice).map(node => {
      const features =
        node.type === "KNOWN" && tokenizer.token_info_dictionary.getFeatures(node.name);
      return features
        ? tokenizer.formatter.formatEntry(node.name, 0, node.type, features.split(","))
        : null;
    });
    return parts.length >= 2 &&
      sameReading(parts.map(part => part?.reading ?? "").join(""), reading) &&
      sameReading(parts.map(part => (part ? readAlone(tokenizer, part) : "")).join(""), reading)
      ? (parts as KuromojiToken[])
      : null;
  };
  const parts = split(true) ?? split(false);
  if (!parts) return [token];
  return parts.flatMap(part => splitCompound(tokenizer, part));
};

type Word = { segment: string; isWordLike: boolean; tokens?: KuromojiToken[] };

const KANA = /^[\p{scx=Hiragana}\p{scx=Katakana}]+$/u;
const ENDS_WITH_DIGIT = /\p{Nd}$/u;

const isSurname = (word?: Word) => {
  const token = word?.tokens?.at(-1);
  return token?.pos_detail_2 === "人名" && token.pos_detail_3 === "姓";
};

const isCopula = (word: Word) => {
  const token = word.tokens?.[0];
  return token?.pos === "助動詞" && COPULAS.has(token.basic_form);
};

const PARTICLE_SOUNDS: Record<string, string> = { ハ: "ワ", ヘ: "エ" };

const readAsWritten = (token: KuromojiToken) =>
  token.pos === "助詞" && token.reading && PARTICLE_SOUNDS[token.reading] === token.pronunciation
    ? { ...token, pronunciation: token.reading }
    : token;

const HIRAGANA = /^\p{scx=Hiragana}+$/u;
const KATAKANA = /^\p{scx=Katakana}+$/u;

const prefixesNext = (word: Word, next?: Word) =>
  word.tokens?.[0]?.pos === "接頭詞" &&
  next !== undefined &&
  !KANA.test(next.segment) &&
  !isJaUnit(next.segment);

const ATTACHED_PARTICLES = new Set(["格助詞", "係助詞", "連体化", "並立助詞"]);

const NAME_PARTICLES = new Set("がの");

const BINDING_PARTICLES = new Set(["係助詞"]);

const CASE_PARTICLES = new Set(["格助詞"]);

const ADVERBIAL_PARTICLES = new Set(["副助詞"]);

const PHRASE_ADVERBS = new Set(["まで", "など", "だけ", "ばかり"]);

const isParticle = (word: Word, kinds: Set<string>) =>
  word.tokens?.length === 1 &&
  word.tokens[0]!.pos === "助詞" &&
  kinds.has(word.tokens[0]!.pos_detail_1);

const isPhraseAdverb = (word: Word) =>
  isParticle(word, ADVERBIAL_PARTICLES) && PHRASE_ADVERBS.has(word.segment);

const isAttachedParticle = (word: Word) =>
  isParticle(word, ATTACHED_PARTICLES) || isPhraseAdverb(word);

const PREDICATES = new Set(["動詞", "形容詞"]);

const PREDICATE_FORMS = new Set(["基本形", "連用タ接続"]);

const isPredicate = (word: Word) =>
  word.tokens?.some(
    token =>
      token.pos === "助動詞" ||
      (token.pos === "助詞" && token.pos_detail_1 === "接続助詞") ||
      (PREDICATES.has(token.pos) &&
        (PREDICATE_FORMS.has(token.conjugated_form ?? "") ||
          (token.pos_detail_1 === "自立" && /\p{sc=Han}/u.test(token.surface_form)))),
  );

const isHonorific = (word: Word) =>
  word.tokens?.length === 1 &&
  word.tokens[0]!.pos_detail_1 === "接尾" &&
  word.tokens[0]!.pos_detail_2 === "人名";

const NAMING_NOUNS = new Set(["固有名詞", "代名詞"]);

const isPronoun = (word: Word) => word.tokens?.at(-1)?.pos_detail_1 === "代名詞";

const isWholeNoun = (word: Word, accepts: (token: KuromojiToken) => boolean) =>
  [...word.segment].length > 1 &&
  (word.tokens?.every(token => token.pos === "名詞" && accepts(token)) ?? true);

const isNamingToken = (token: KuromojiToken) => NAMING_NOUNS.has(token.pos_detail_1);

const isPlaceToken = (token: KuromojiToken) =>
  isNamingToken(token) && token.pos_detail_2 !== "人名";

const isAnyToken = () => true;

const HONORIFIC_WORDS = new Set(["様", "君", "氏", "殿", "先生", "選手"]);

const isSuffixWord = (word: Word) =>
  word.tokens?.[0]?.pos_detail_1 === "接尾" ||
  HONORIFIC_WORDS.has(word.segment) ||
  isJaUnit(word.segment);

const isDeterminer = (word: Word) => word.tokens?.length === 1 && word.tokens[0]!.pos === "連体詞";

const isLink = (word: Word) => isAttachedParticle(word) || word.segment === "の";

const separatesNouns = (run: Word[], i: number, start: number, end: number) => {
  const word = run[i]!;
  if (i > 0 && isPronoun(run[i - 1]!) && (isLink(word) || isParticle(word, ADVERBIAL_PARTICLES)))
    return true;
  if (i === end - 1 && end < run.length && isDeterminer(word)) return true;
  if (!isLink(word)) return false;
  if (i > start && isLink(run[i - 1]!) && (i === end - 1 || isWholeNoun(run[i + 1]!, isAnyToken)))
    return true;
  if (i === end - 1) {
    if (i === start) return start > 0;
    if (end === run.length) return isPhraseAdverb(word);
    const inName = NAME_PARTICLES.has(word.segment) && [...run[end]!.segment].length === 1;
    return !isSuffixWord(run[end]!) && !inName;
  }
  if (isLink(run[i + 1]!)) return true;
  if (i === start) return isWholeNoun(run[i + 1]!, start > 0 ? isAnyToken : isNamingToken);
  return (
    isWholeNoun(run[i + 1]!, isNamingToken) ||
    (isWholeNoun(run[i - 1]!, isPlaceToken) && isWholeNoun(run[i + 1]!, isAnyToken))
  );
};

const startsPhrase = (run: Word[], i: number, start: number) =>
  isAttachedParticle(run[i]!) &&
  (i === start
    ? start > 0
    : (!NAME_PARTICLES.has(run[i]!.segment) ||
        isPronoun(run[i - 1]!) ||
        isAttachedParticle(run[i - 1]!)) &&
      !isParticle(run[i - 1]!, BINDING_PARTICLES) &&
      !(isParticle(run[i]!, CASE_PARTICLES) && isAttachedParticle(run[i - 1]!)));

const isCounter = (word?: Word, previous?: Word) =>
  word?.tokens?.[0]?.pos_detail_1 === "接尾" && ENDS_WITH_DIGIT.test(previous?.segment ?? "");

const endsNounPhrase = (words: Word[]) =>
  isPronoun(words.at(-1)!) ||
  ENDS_WITH_DIGIT.test(words.at(-2)?.segment ?? "") ||
  words.at(-1)!.tokens?.at(-1)?.pos === "助詞" ||
  (isJaUnit(words.at(-1)!.segment) && /[\p{L}\p{N}]/u.test(words.at(-2)?.segment ?? ""));

const nameStretches = (run: Word[], from: number) => {
  const stretches: (number | undefined)[] = run.map(() => undefined);
  let start = from;
  while (start < run.length) {
    if (!HIRAGANA.test(run[start]!.segment)) {
      start++;
      continue;
    }
    let end = start;
    while (end < run.length && HIRAGANA.test(run[end]!.segment)) end++;
    const particle = run.findIndex((word, i) => i >= start && i < end && isAttachedParticle(word));
    if (particle < 0 || !run.slice(particle + 1).some(isPredicate)) {
      let from = start;
      for (let i = start; i < end; i++) {
        if (separatesNouns(run, i, start, end)) from = i + 1;
        else stretches[i] = from;
      }
    } else if (run[end] && isJaUnit(run[end]!.segment)) {
      let from = start;
      for (let i = start; i < end; i++) {
        if (
          isPredicate(run[i]!) ||
          isPronoun(run[i]!) ||
          (i < end - 1 && startsPhrase(run, i, start))
        )
          from = i + 1;
      }
      stretches.fill(from, from, end);
    }
    start = end;
  }
  return stretches;
};

const joinsInMixedRun = (last: Word, word: Word, next: Word | undefined, sameName: boolean) =>
  !isSurname(last) &&
  !isCopula(word) &&
  !isHonorific(word) &&
  !prefixesNext(word, next) &&
  ((sameName && HIRAGANA.test(last.segment) && HIRAGANA.test(word.segment)) ||
    (KATAKANA.test(last.segment) &&
      KATAKANA.test(word.segment) &&
      Math.min([...last.segment].length, [...word.segment].length) <= 2));

const joinKanaRuns = (words: Word[]) => {
  const result: Word[] = [];
  let run: Word[] = [];
  const flush = () => {
    const counter = isCounter(run[0], result.at(-1)) ? 1 : 0;
    const allKana = !counter && run.length > 1 && run.every(word => KANA.test(word.segment));
    const stretches = allKana ? [] : nameStretches(run, counter);
    const joins = (last: Word, word: Word, i: number) =>
      allKana
        ? !isSurname(last) && !isCopula(word)
        : joinsInMixedRun(
            last,
            word,
            run[i + 1],
            stretches[i] !== undefined && stretches[i] === stretches[i - 1],
          );
    const joined: Word[] = [];
    const kana = new Set<Word>();
    run.forEach((word, i) => {
      const last = joined.at(-1);
      if (last && joins(last, word, i)) {
        last.segment += word.segment;
        last.tokens = last.tokens && word.tokens && [...last.tokens, ...word.tokens];
        kana.add(last);
      } else {
        joined.push({ ...word });
      }
    });
    result.push(
      ...joined.map(word =>
        allKana || kana.has(word) ? { ...word, tokens: word.tokens?.map(readAsWritten) } : word,
      ),
    );
    run = [];
  };
  for (const word of words) {
    if (word.isWordLike) {
      run.push(word);
    } else {
      flush();
      result.push(word);
    }
  }
  flush();
  return result;
};

export const segmentJapanese = async (text: string) => {
  const analyzer = await getKuromojiAnalyzer();
  const tokenizer = (analyzer as unknown as { _analyzer: Tokenizer })._analyzer;
  const parsed = (await analyzer.parse(text)).flatMap(token => {
    const parts =
      token.pos === "名詞" && token.pos_detail_1 === "固有名詞"
        ? splitCompound(tokenizer, token)
        : [token];
    return parts.map(part => ({ token: part, inContext: parts.length === 1 }));
  });
  const words: Word[] = [];
  let joinsNext = false;
  for (const [index, { token, inContext }] of parsed.entries()) {
    const last = words.at(-1);
    if (
      last?.isWordLike &&
      isInfix(token, parsed[index + 1]?.token) &&
      !(token.surface_form === "の" && endsNounPhrase(words))
    ) {
      last.segment += INFIXES[token.surface_form];
      delete last.tokens;
      joinsNext = token.surface_form !== "ー";
      continue;
    }
    const parts = token.surface_form.split(/([^\p{L}\p{M}]+)/u).filter(Boolean);
    const tokens = inContext && parts.length === 1 && readsInContext(token) ? [token] : undefined;
    parts.forEach((part, i) => {
      const isWordLike = token.pos !== "記号" && /\p{L}/u.test(part);
      const last = words.at(-1);
      if (
        i === 0 &&
        last?.isWordLike &&
        isWordLike &&
        ((joinsNext && !isJaUnit(part) && token.pos !== "接頭詞") ||
          joinsPrevious(token) ||
          (token.pos_detail_1 === "接尾" && JOINED_SUFFIXES.has(part)) ||
          CANNOT_START.test(part) ||
          isGivenNamePart(token, last.tokens?.at(-1)))
      ) {
        last.segment += part;
        last.tokens = last.tokens && tokens && [...last.tokens, ...tokens];
      } else {
        words.push({ segment: part, isWordLike, tokens });
      }
    });
    joinsNext = false;
  }
  return joinKanaRuns(words);
};
