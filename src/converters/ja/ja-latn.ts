import { Text } from "types";

export const jaLatn = async <T = Text>(
  text: Text,
  { units = true, counters = units }: { units?: boolean; counters?: boolean } = {},
): Promise<T> => {
  const { normalizeJa } = await import("helpers/normalizeJa");
  const { wordSplitter } = await import("helpers/wordSplitter");
  const { getKuroshiro } = await import("helpers/getKuroshiro");
  const { dropJaUnits, jaUnitMarker } = await import("helpers/jaUnits");
  const { mapText } = await import("helpers/convertText");

  const kuroshiro = await getKuroshiro();

  return (await mapText(text, async text => {
    const mark = jaUnitMarker({ units, counters });
    return dropJaUnits(
      await wordSplitter(normalizeJa(text), "ja", async (text, _, tokens, counter) =>
        mark(text, await kuroshiro.convert(text, { to: "romaji" }, tokens), tokens, counter),
      ),
    );
  })) as T;
};
