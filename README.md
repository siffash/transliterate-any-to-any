<div align="center">

# transliterate-any-to-any

TypeScript library for [orthographic transcription](https://en.wikipedia.org/wiki/Orthographic_transcription) between [52 languages](#supported-languages)

###### 🚀 [Playground](https://transliterate-any-to-any.js.org) · 📱 [Android app](https://play.google.com/store/apps/details?id=com.transliterate_any_to_any) · 🧩 [Chrome extension](https://chromewebstore.google.com/detail/transliterate-between-52/odmcmcjgiepeehbblcmacnccooejikka) · 📍 [OSM tool](https://github.com/siffash/osm-transliterator)

</div>

---

### Most suitable for proper nouns:

- Geographical names, toponyms (e.g. names of cities, neighborhoods, streets, villages, rivers, mountains, etc.)
- People names, anthroponyms (e.g. first / middle / last names, nicknames, pseudonyms, names of pets, etc.)
- Business names, ergonyms (e.g. names of companies, organizations, institutions, brands, trademarks, etc.)

### Features:

- Supports any language pair from the [supported languages list](#supported-languages). This includes converting between languages of same script (see [Maltese to Latvian example](#examples)).
- Based on rules & dictionaries, no machine learning overhead.
- Always produces the same output for the given input. The results are consistent, no risk of AI hallucinations.
- Dynamically imports only the libraries/mappings/rules/dictionaries needed for the given language pair.
- Supports batching - you can pass an array of strings.
- Works in browser - but it's recommended to be used in a Web Worker (see the [demo implementation](https://github.com/siffash/transliterate-any-to-any/tree/main/demo)).
- Also available as an offline [Android app](https://play.google.com/store/apps/details?id=com.transliterate_any_to_any) and a [Chrome extension](https://chromewebstore.google.com/detail/transliterate-between-52/odmcmcjgiepeehbblcmacnccooejikka), both built from the [demo](https://github.com/siffash/transliterate-any-to-any/tree/main/demo).
- Used by [osm-transliterator](https://github.com/siffash/osm-transliterator) to fill missing `name:<lang>` tags in OpenStreetMap data.
- Read more about [background, design decisions and examples](https://realpandablog.wordpress.com/2026/09/03/transliterate-any-to-any/).

<a id="installation"></a>

## 📥 Installation

```bash
npm install transliterate-any-to-any
```

<a id="examples"></a>

## 💡 Examples

```typescript
import { transliterate } from "transliterate-any-to-any";

// Maltese → Latvian
await transliterate("Marsaxlokk", { from: "mt", to: "lv" }); // → Marsašlok

// French → Russian
await transliterate("Pierre Richard", { from: "fr", to: "ru" }); // → Пьер Ришар

// English → Korean
await transliterate("Sean Connery", { from: "en", to: "ko" }); // → 숀 코너리

// Greek → Armenian
await transliterate("Λάρισα", { from: "el", to: "hy" }); // → Լարիսա

// Bulgarian → Czech
await transliterate("Копривщица", { from: "bg", to: "cs" }); // → Koprivštica

// Japanese → Arabic
await transliterate("青森", { from: "ja", to: "ar" }); // → أوموري

// Korean → English
await transliterate(["서울", "부산"], { from: "ko", to: "en" }); // → ["Seoul", "Busan"]

// Chinese → Bulgarian
await transliterate(["上海", "广州"], { from: "zh", to: "bg" }); // → ["Шанхай", "Гуанджоу"]

// Hindi → Hebrew
await transliterate(["मुंबई", "कोलकाता"], { from: "hi", to: "he" }); // → ["קולקטה" ,"מומבאי"]
```

## 🛠️ API Reference

### `transliterate(text, options): string | string[]`

| Parameter | Type                 | Required | Description                              |
| --------- | -------------------- | -------- | ---------------------------------------- |
| `text`    | `string \| string[]` | Yes      | Source text - string or array of strings |
| `options` | `object`             | Yes      | Options object - see below               |

#### Options

| Object property | Type                              | Required | Default                                            | Description                                                                  |
| --------------- | --------------------------------- | -------- | -------------------------------------------------- | ---------------------------------------------------------------------------- |
| `from`          | `string`                          | No       | detected with [`detectLanguage`](#detect-language) | Source language in [BCP 47](https://en.wikipedia.org/wiki/IETF_language_tag) |
| `to`            | `string`                          | Yes      | –                                                  | Target language in [BCP 47](https://en.wikipedia.org/wiki/IETF_language_tag) |
| `spelling`      | `"orthographic" \| "established"` | No       | `"orthographic"`                                   | Spelling style - see [Spelling](#spelling)                                   |

<a id="detect-language"></a>

## 🔍 Detect Language

If you don't know the source language in advance, you can guess it from the letters/characters of the source text with the function `detectLanguage`:

```typescript
import { detectLanguage } from "transliterate-any-to-any";

detectLanguage("თბილისი"); // → "ka"
detectLanguage("Київ"); // → "uk"
detectLanguage("Müller"); // → "de"
detectLanguage(["東京", "みやざき"]); // → "ja"
detectLanguage("123"); // → undefined (no letters)
detectLanguage("Иван Ivan"); // → throws an error (mixed scripts)
```

When the text could belong to several languages, it falls back to the most common one:

- Chinese `zh` over Japanese `ja`;
- Arabic `ar` over Persian `fa` & Urdu `ur`;
- Russian `ru` over Ukrainian `uk`, Bulgarian `bg`, Macedonian `mk`, Kazakh `kk` & Tajik `tg`;
- English `en` over other Latin-script languages; then German `de`, French `fr`, Spanish `es` & Turkish `tr` over the rest.

It returns `undefined` if the text has no letters or contains letters that no supported language uses, and throws an error if the text mixes letters of different languages.

By default, `transliterate` calls `detectLanguage` when `from` is omitted:

```typescript
await transliterate("Київ", { to: "en" }); // → Kyiv
```

## ⏭️ Skip Same-Script Pairs

By default, the library transliterates text even when the source & target languages use the same script (see the [Maltese to Latvian example](#examples)). To keep the text unchanged for such pairs, compare the languages' scripts before calling `transliterate`:

```typescript
import { languages } from "transliterate-any-to-any";

if (languages[sourceLanguage]?.script !== languages[targetLanguage]?.script) {
  await transliterate(text, { from: sourceLanguage, to: targetLanguage });
}
```

For Latin-script target languages, `spelling: "established"` does this for you (see below).

<a id="spelling"></a>

## 🔤 Spelling

By default (`spelling: "orthographic"`), the library re-spells names by the target language's own spelling rules ([orthographic transcription](https://en.wikipedia.org/wiki/Orthographic_transcription)). Real usage differs: many Latin-script languages simply keep Latin-script names unchanged and keep the English romanization for names from some scripts. With `spelling: "established"`, transliteration to Latin-script languages follows [Transliterating to Latin-Script Languages](https://github.com/siffash/transliterate-any-to-any/tree/main/docs/transliterating-to-latin.md):

```typescript
// Chinese → German: the English romanization is used
await transliterate("成都", { from: "zh", to: "de", spelling: "orthographic" }); // → Tschengdu
await transliterate("成都", { from: "zh", to: "de", spelling: "established" }); // → Chengdu

// Ukrainian → German: the German spelling is used
await transliterate("Харків", { from: "uk", to: "de", spelling: "orthographic" }); // → Charkiw
await transliterate("Харків", { from: "uk", to: "de", spelling: "established" }); // → Charkiw

// French → German: the name is kept unchanged
await transliterate("Bordeaux", { from: "fr", to: "de", spelling: "orthographic" }); // → Bordo
await transliterate("Bordeaux", { from: "fr", to: "de", spelling: "established" }); // → Bordeaux

// French → Lithuanian: the name is re-spelled
await transliterate("Bordeaux", { from: "fr", to: "lt", spelling: "orthographic" }); // → Bordo
await transliterate("Bordeaux", { from: "fr", to: "lt", spelling: "established" }); // → Bordo
```

The option has no effect on non-Latin-script target languages.

To check whether the option can change the transliteration of a language pair (e.g. to offer the choice only where it matters), use the function `spellingAffects`:

```typescript
import { spellingAffects } from "transliterate-any-to-any";

spellingAffects({ from: "zh", to: "de" }); // → true (the English romanization)
spellingAffects({ from: "fr", to: "de" }); // → true (kept unchanged)
spellingAffects({ from: "uk", to: "de" }); // → false (the German spelling either way)
spellingAffects({ from: "fr", to: "lt" }); // → false (re-spelled either way)
spellingAffects({ from: "fr", to: "ru" }); // → false (non-Latin-script target)
```

## ✅ Validate Language

By default, the library validates the source text against the source language. This is done by checking if the source text contains only the letters/characters from the language's alphabet/script:

```typescript
await transliterate("ლევან", { from: "en", to: "zh" }); // → throws an error
```

If you need to do it yourself, you can use the function `validateLanguage`:

```typescript
import { validateLanguage, languages } from "transliterate-any-to-any";

if (!validateLanguage("en", "ლევან")) {
  throw new Error(`The text does not match ${languages["en"].name}.`);
}
```

<a id="supported-languages"></a>

## 🌍 Supported Languages

| English name  | [BCP 47](https://en.wikipedia.org/wiki/IETF_language_tag) | [ISO 15924 script](https://en.wikipedia.org/wiki/ISO_15924) | Countries where it's mostly used                                      |
| ------------- | --------------------------------------------------------- | ----------------------------------------------------------- | --------------------------------------------------------------------- |
| Chinese       | zh                                                        | Hani (Hanzi+Kanji+Hanja)                                    | China, Taiwan, Singapore                                              |
| Japanese      | ja                                                        | Jpan (Hira+Kana+Han)                                        | Japan                                                                 |
| Korean        | ko                                                        | Kore (Hangul)                                               | South Korea, North Korea                                              |
| Thai          | th                                                        | Thai                                                        | Thailand, Cambodia, Myanmar                                           |
| Hindi         | hi                                                        | Deva                                                        | India                                                                 |
| Bengali       | bn                                                        | Beng                                                        | Bangladesh, India                                                     |
| Arabic        | ar                                                        | Arab                                                        | Saudi Arabia, UAE, Egypt, many Middle Eastern/North African countries |
| Persian       | fa                                                        | Arab                                                        | Iran, Afghanistan                                                     |
| Urdu          | ur                                                        | Arab                                                        | Pakistan, India                                                       |
| Hebrew        | he                                                        | Hebr                                                        | Israel                                                                |
| Georgian      | ka                                                        | Geor                                                        | Georgia                                                               |
| Armenian      | hy                                                        | Armn                                                        | Armenia, Russia, Georgia, France                                      |
| Greek         | el                                                        | Grek                                                        | Greece, Cyprus                                                        |
| Russian       | ru                                                        | Cyrl                                                        | Russia, Belarus, Kazakhstan, Kyrgyzstan, Ukraine                      |
| Ukrainian     | uk                                                        | Cyrl                                                        | Ukraine                                                               |
| Bulgarian     | bg                                                        | Cyrl                                                        | Bulgaria                                                              |
| Macedonian    | mk                                                        | Cyrl                                                        | North Macedonia                                                       |
| Kazakh        | kk                                                        | Cyrl                                                        | Kazakhstan, Russia                                                    |
| Tajik         | tg                                                        | Cyrl                                                        | Tajikistan, Uzbekistan                                                |
| English       | en                                                        | Latn                                                        | United Kingdom, Ireland, Malta                                        |
| German        | de                                                        | Latn                                                        | Germany, Austria, Switzerland, Belgium, Luxembourg, Liechtenstein     |
| French        | fr                                                        | Latn                                                        | France, Belgium, Switzerland, Luxembourg                              |
| Spanish       | es                                                        | Latn                                                        | Spain, Andorra                                                        |
| Turkish       | tr                                                        | Latn                                                        | Turkey, Cyprus (Turkish community)                                    |
| Azerbaijani   | az                                                        | Latn                                                        | Azerbaijan, Russia, Georgia                                           |
| Serbian       | sr                                                        | Latn                                                        | Serbia, Bosnia and Herzegovina, Montenegro, Kosovo                    |
| Croatian      | hr                                                        | Latn                                                        | Croatia, Bosnia and Herzegovina                                       |
| Bosnian       | bs                                                        | Latn                                                        | Bosnia and Herzegovina                                                |
| Catalan       | ca                                                        | Latn                                                        | Spain (Catalonia, Valencia, Balearic Islands), Andorra                |
| Czech         | cs                                                        | Latn                                                        | Czech Republic                                                        |
| Danish        | da                                                        | Latn                                                        | Denmark                                                               |
| Estonian      | et                                                        | Latn                                                        | Estonia                                                               |
| Finnish       | fi                                                        | Latn                                                        | Finland                                                               |
| Hungarian     | hu                                                        | Latn                                                        | Hungary                                                               |
| Indonesian    | id                                                        | Latn                                                        | Indonesia                                                             |
| Icelandic     | is                                                        | Latn                                                        | Iceland                                                               |
| Italian       | it                                                        | Latn                                                        | Italy, Switzerland, San Marino, Vatican City                          |
| Luxembourgish | lb                                                        | Latn                                                        | Luxembourg                                                            |
| Lithuanian    | lt                                                        | Latn                                                        | Lithuania                                                             |
| Latvian       | lv                                                        | Latn                                                        | Latvia                                                                |
| Malay         | ms                                                        | Latn                                                        | Malaysia, Brunei, Singapore                                           |
| Maltese       | mt                                                        | Latn                                                        | Malta                                                                 |
| Dutch         | nl                                                        | Latn                                                        | Netherlands, Belgium                                                  |
| Norwegian     | no                                                        | Latn                                                        | Norway                                                                |
| Polish        | pl                                                        | Latn                                                        | Poland                                                                |
| Portuguese    | pt                                                        | Latn                                                        | Portugal                                                              |
| Romanian      | ro                                                        | Latn                                                        | Romania, Moldova                                                      |
| Slovak        | sk                                                        | Latn                                                        | Slovakia                                                              |
| Slovene       | sl                                                        | Latn                                                        | Slovenia                                                              |
| Albanian      | sq                                                        | Latn                                                        | Albania, Kosovo, North Macedonia                                      |
| Swedish       | sv                                                        | Latn                                                        | Sweden, Finland                                                       |
| Vietnamese    | vi                                                        | Latn                                                        | Vietnam                                                               |

## 📦 Third-Party Libraries Used

- [pinyin-pro](https://github.com/zh-lx/pinyin-pro) - for handling Chinese Pinyin
- [jieba-wasm](https://github.com/fengkx/jieba-wasm) - for handling Chinese word segmentation (needs WebAssembly: where it can't run, Chinese falls back to the JS engine's `Intl.Segmenter`, with a console warning)
- [opencc-js](https://github.com/nk2028/opencc-js) - for handling Traditional & Simplified Chinese & Japanese Kanji (Shinjitai)
- [kuroshiro](https://github.com/hexenq/kuroshiro), [kuroshiro-analyzer-kuromoji](https://github.com/hexenq/kuroshiro-analyzer-kuromoji), [kuromoji](https://github.com/takuyaa/kuromoji.js) - for handling Japanese Hiragana & Katakana (patched for browser compatibility)
- [aromanize](https://github.com/fujaru/aromanize-js) - for handling Korean Hangul (patched for browser compatibility)
- [hangul-js](https://github.com/e-/Hangul.js) - for handling Korean Hangul
- [thai-romanization](https://github.com/Pcampus-Studio/Pcampus-thai-romanization) - for handling Thai
- [hanviet-pinyin-words](https://github.com/ph0ngp/hanviet-pinyin-words) - for handling Vietnamese
- [phonemize](https://github.com/hans00/phonemize) - for converting some languages to IPA
- [icu-transliterator](https://github.com/longnow/node-icu-transliterator) - for verifying the JS implementation of [ICU](https://icu.unicode.org/)'s [RuleBasedTransliterator (RBT)](https://unicode-org.github.io/icu/userguide/transforms/)

## 🤝 Contributing & Support

- Report a wrong spelling or a bug in [Issues](https://github.com/siffash/transliterate-any-to-any/issues), ask questions in [Discussions](https://github.com/siffash/transliterate-any-to-any/discussions).
- See [CONTRIBUTING.md](https://github.com/siffash/transliterate-any-to-any/blob/main/.github/CONTRIBUTING.md) for how to contribute and [CODE_OF_CONDUCT.md](https://github.com/siffash/transliterate-any-to-any/blob/main/.github/CODE_OF_CONDUCT.md) for the code of conduct.
