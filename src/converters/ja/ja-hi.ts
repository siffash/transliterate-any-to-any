import { Text } from "types";

export const jaHi = async (text: Text) => {
  const { convertText } = await import("helpers/convertText");
  const { jaIpaRules } = await import("data/ja/ja-ipa.rules");
  const { ipaHiLongARules } = await import("data/ipa/ipa-hi_long-a.rules");
  const { ipaILongRules } = await import("data/ipa/ipa_i-long.rules");
  const { ipaHiRules } = await import("data/ipa/ipa-hi.rules");
  const { jaIpa } = await import("converters/ja/ja-ipa");

  return convertText(text, jaIpaRules + ipaHiLongARules + ipaILongRules + ipaHiRules, {
    source: jaIpa,
  });
};
