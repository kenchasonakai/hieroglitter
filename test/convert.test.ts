import { describe, expect, it } from "vitest";
import {
  BLANK_HIEROGLYPH,
  UNREADABLE_KANJI_HIEROGLYPHS,
  toHieroglyph,
  toHieroglyphics,
  toHiragana,
  unreadableKanjiHieroglyph,
} from "../src/japanese/convert";
import { validateBody } from "../src/validate";

describe("ヒエログリフ変換", () => {
  it("漢字の文を、小さい「ょ」を落とした読みのヒエログリフにする", () => {
    expect(toHiragana("今日はいい天気")).toBe("きょうはいいてんき");
    expect(toHieroglyphics("今日はいい天気")).toBe("𓎡𓇋𓅱𓎛𓄿𓇋𓇋𓏏𓇋𓈖𓎡𓇋");
  });

  it("アルファベットはそのまま対応するヒエログリフにする", () => {
    expect(toHieroglyphics("kyouhaiitenki")).toBe("𓎡𓇋𓍯𓅱𓎛𓄿𓇋𓇋𓏏𓇋𓈖𓎡𓇋");
  });

  it("記号だけのときは空白を表すヒエログリフにする", () => {
    expect(toHieroglyphics("!!!!!!!!!!")).toBe("𓋴𓏤𓄿𓎡𓇋");
  });

  it("X は k と s の二つになる", () => {
    expect(toHieroglyph("X")).toBe("𓎡𓋴");
  });

  it("送り仮名のある言葉を読む", () => {
    expect(toHiragana("東京で食べたい")).toBe("とうきょうでたべたい");
    expect(toHiragana("高い")).toBe("たかい");
  });

  it("常用漢字にない一文字の言葉は単語辞書の読みを使う", () => {
    expect(toHiragana("鰯を食べた")).toBe("いわしをたべた");
  });
});

describe("辞書で読めない漢字", () => {
  const glyphs: readonly string[] = UNREADABLE_KANJI_HIEROGLYPHS;

  it("消さずに代わりのヒエログリフを1文字当てる", () => {
    expect(toHiragana("龍")).toBe("龍");
    const glyph = toHieroglyphics("龍");
    expect(glyph).not.toBe(BLANK_HIEROGLYPH);
    expect(glyphs).toContain(glyph);
  });

  it("同じ漢字はいつも同じ記号になる", () => {
    expect(unreadableKanjiHieroglyph("龍")).toBe(unreadableKanjiHieroglyph("龍"));
    expect(toHieroglyphics("龍々")).toBe(unreadableKanjiHieroglyph("龍").repeat(2));
  });

  it("読める字と混ざっても文が短くならない", () => {
    expect(toHiragana("蕁麻疹")).toBe("蕁ま疹");
    expect(toHieroglyphics("蕁麻疹")).toBe(
      `${unreadableKanjiHieroglyph("蕁")}𓅓𓄿${unreadableKanjiHieroglyph("疹")}`,
    );
  });

  it("サロゲートペアの漢字も1文字として扱う", () => {
    expect(toHiragana("𠮷野家")).toBe("𠮷やいえ");
    expect(toHieroglyphics("𠮷")).toBe(unreadableKanjiHieroglyph("𠮷"));
  });
});

describe("投稿のバリデーション", () => {
  it("空と数字を拒む", () => {
    expect(validateBody("")).toBe("empty");
    expect(validateBody("   ")).toBe("empty");
    expect(validateBody("123456")).toBe("invalid");
  });

  it("日本語とアルファベットと記号を受け付ける", () => {
    expect(validateBody("今日はいい天気")).toBeNull();
    expect(validateBody("kyouhaiitenki")).toBeNull();
    expect(validateBody("!!!!!!!!!!")).toBeNull();
  });

  it("常用漢字の外や拡張領域の漢字も受け付ける", () => {
    expect(validateBody("𠮷野家")).toBeNull();
    expect(validateBody("﨑")).toBeNull();
    expect(validateBody("\u9FE6")).toBeNull();
    expect(validateBody("佐々木")).toBeNull();
  });
});
