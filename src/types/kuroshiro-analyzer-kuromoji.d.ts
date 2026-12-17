declare module "kuroshiro-analyzer-kuromoji" {
  export interface KuromojiToken {
    surface_form: string;
    pos: string;
    pos_detail_1: string;
    pos_detail_2: string;
    pos_detail_3: string;
    conjugated_form?: string;
    basic_form: string;
    reading?: string;
    pronunciation?: string;
  }

  export default class KuromojiAnalyzer {
    constructor(config?: unknown);
    init(): Promise<void>;
    parse(text: string): Promise<KuromojiToken[]>;
  }
}
