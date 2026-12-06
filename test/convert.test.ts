import { describe, expect, it } from "vitest";
import { toHieroglyph, toHieroglyphics, toHiragana } from "../src/japanese/convert";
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
});
