import { KANJI_DICTIONARY, WORD_DICTIONARY } from "../dict/generated";

/**
 * 漢字を含む本文をヒエログリフにする。
 *
 * 1. 自前の辞書で漢字をひらがなにする（JMdict の常用語 + 常用漢字の音訓）
 * 2. 1文字ずつローマ字にする。小さい仮名は旧 miyabi 0.1.1 と同じく落とす
 * 3. アルファベットをヒエログリフにする（pharaoh_lang と同じ対応表）
 *
 * 辞書で読めない漢字は消さずに、絵として目立つヒエログリフを1文字当てる。
 * どれを当てるかは文字コードで決めるので、同じ漢字はいつも同じ記号になる。
 */

export const BLANK_HIEROGLYPH = "𓋴𓏤𓄿𓎡𓇋";

/** 読めない漢字の代わりに出す記号。人、女、ホルスの目、牛、魚、スカラベ、太陽、アンク。 */
export const UNREADABLE_KANJI_HIEROGLYPHS = ["𓀀", "𓁐", "𓂀", "𓃒", "𓆛", "𓆣", "𓇳", "𓋹"] as const;

const LETTERS: Record<string, string> = {
  A: "𓄿",
  B: "𓃀",
  C: "𓎡",
  D: "𓂧",
  E: "𓇋",
  F: "𓆑",
  G: "𓎼",
  H: "𓎛",
  I: "𓇋",
  J: "𓆓",
  K: "𓎡",
  L: "𓃭",
  M: "𓅓",
  N: "𓈖",
  O: "𓍯",
  P: "𓏤",
  Q: "𓏘",
  R: "𓂋",
  S: "𓋴",
  T: "𓏏",
  U: "𓅱",
  V: "𓆑",
  W: "𓅱",
  X: "𓎡𓋴",
  Y: "𓇋",
  Z: "𓊃",
};

const KANA_TO_ROMAN: Record<string, string> = {
  ア: "a",
  イ: "i",
  ウ: "u",
  エ: "e",
  オ: "o",
  カ: "ka",
  キ: "ki",
  ク: "ku",
  ケ: "ke",
  コ: "ko",
  サ: "sa",
  シ: "shi",
  ス: "su",
  セ: "se",
  ソ: "so",
  タ: "ta",
  チ: "chi",
  ツ: "tsu",
  テ: "te",
  ト: "to",
  ナ: "na",
  ニ: "ni",
  ヌ: "nu",
  ネ: "ne",
  ノ: "no",
  ハ: "ha",
  ヒ: "hi",
  フ: "fu",
  ヘ: "he",
  ホ: "ho",
  マ: "ma",
  ミ: "mi",
  ム: "mu",
  メ: "me",
  モ: "mo",
  ヤ: "ya",
  ユ: "yu",
  ヨ: "yo",
  ラ: "ra",
  リ: "ri",
  ル: "ru",
  レ: "re",
  ロ: "ro",
  ワ: "wa",
  ヰ: "i",
  ヱ: "e",
  ヲ: "o",
  ン: "n",
  ガ: "ga",
  ギ: "gi",
  グ: "gu",
  ゲ: "ge",
  ゴ: "go",
  ザ: "za",
  ジ: "ji",
  ズ: "zu",
  ゼ: "ze",
  ゾ: "zo",
  ダ: "da",
  ヂ: "ji",
  ヅ: "zu",
  デ: "de",
  ド: "do",
  バ: "ba",
  ビ: "bi",
  ブ: "bu",
  ベ: "be",
  ボ: "bo",
  パ: "pa",
  ピ: "pi",
  プ: "pu",
  ペ: "pe",
  ポ: "po",
};

const HAN = /^\p{Script=Han}$/u;

type KanjiReading = {
  on: string[];
  kun: string[];
};

type WordHit = {
  length: number;
  reading: string;
};

const words = new Map<string, string>();
let maxWordLength = 2;
for (const line of WORD_DICTIONARY.split("\n")) {
  const space = line.indexOf(" ");
  if (space <= 0) continue;
  const surface = line.slice(0, space);
  words.set(surface, line.slice(space + 1));
  if (surface.length > maxWordLength) maxWordLength = surface.length;
}

const kanji = new Map<string, KanjiReading>();
for (const line of KANJI_DICTIONARY.split("\n")) {
  const [character, on, kun] = line.split("\t");
  if (!character) continue;
  kanji.set(character, {
    on: on ? on.split(",").filter(Boolean) : [],
    kun: kun ? kun.split(",").filter(Boolean) : [],
  });
}

function kataToHira(value: string): string {
  return value.replace(/[ァ-ン]/g, (char) => String.fromCharCode(char.charCodeAt(0) - 0x60));
}

function toKatakanaChar(char: string): string {
  const code = char.charCodeAt(0);
  if (code >= 0x3041 && code <= 0x3096) return String.fromCharCode(code + 0x60);
  return char;
}

function splitKun(kun: string): { stem: string; okuri: string; suffix: boolean } {
  const suffix = kun.startsWith("-");
  const cleaned = kun.replace(/^-/, "").replace(/-$/, "");
  const dot = cleaned.indexOf(".");
  if (dot === -1) return { stem: cleaned, okuri: "", suffix };
  return { stem: cleaned.slice(0, dot), okuri: cleaned.slice(dot + 1), suffix };
}

function firstKunStem(entry: KanjiReading): string {
  for (const kun of entry.kun) {
    const parsed = splitKun(kun);
    if (!parsed.suffix && parsed.stem) return parsed.stem;
  }
  return "";
}

function charAt(input: string, index: number): string {
  const code = input.codePointAt(index);
  return code === undefined ? "" : String.fromCodePoint(code);
}

function readSingleKanji(char: string, following: string): string {
  const entry = kanji.get(char);
  if (!entry) return words.get(char) ?? "";
  if (HAN.test(charAt(following, 0))) {
    if (entry.on[0]) return kataToHira(entry.on[0]);
    return firstKunStem(entry);
  }
  for (const kun of entry.kun) {
    const parsed = splitKun(kun);
    if (parsed.stem && parsed.okuri && following.startsWith(parsed.okuri)) return parsed.stem;
  }
  return firstKunStem(entry) || (entry.on[0] ? kataToHira(entry.on[0]) : "");
}

function longestWord(input: string, index: number): WordHit | null {
  const limit = Math.min(maxWordLength, input.length - index);
  for (let length = limit; length >= 2; length -= 1) {
    const surface = input.slice(index, index + length);
    const reading = words.get(surface);
    if (reading) return { length, reading };
  }
  return null;
}

/**
 * 漢字をひらがなにする。辞書で読めない漢字はそのまま残す。
 */
export function toHiragana(input: string): string {
  let index = 0;
  let result = "";
  let repeatedReading = "";
  while (index < input.length) {
    const char = charAt(input, index);
    if (char === "々" && repeatedReading) {
      result += repeatedReading;
      index += char.length;
      continue;
    }
    if (HAN.test(char)) {
      const match = longestWord(input, index);
      if (match) {
        result += match.reading;
        repeatedReading = "";
        index += match.length;
        continue;
      }
      const reading = readSingleKanji(char, input.slice(index + char.length)) || char;
      result += reading;
      repeatedReading = reading;
      index += char.length;
      continue;
    }
    result += char;
    repeatedReading = "";
    index += char.length;
  }
  return result;
}

export function unreadableKanjiHieroglyph(char: string): string {
  const code = char.codePointAt(0) ?? 0;
  return UNREADABLE_KANJI_HIEROGLYPHS[code % UNREADABLE_KANJI_HIEROGLYPHS.length] ?? "";
}

/**
 * ひらがなをローマ字にする。読めずに残った漢字は、代わりのヒエログリフにしておく。
 */
export function toRoman(input: string): string {
  let result = "";
  for (const char of input) {
    if (/^[a-zA-Z]$/.test(char)) {
      result += char.toUpperCase();
      continue;
    }
    if (HAN.test(char)) {
      result += unreadableKanjiHieroglyph(char);
      continue;
    }
    const roman = KANA_TO_ROMAN[toKatakanaChar(char)];
    if (roman) result += roman.toUpperCase();
  }
  return result;
}

export function toHieroglyph(roman: string): string {
  let result = "";
  for (const char of roman) {
    result += LETTERS[char.toUpperCase()] ?? char;
  }
  return result;
}

export function toHieroglyphics(body: string): string {
  const roman = toRoman(toHiragana(body));
  if (roman.length === 0) return BLANK_HIEROGLYPH;
  return toHieroglyph(roman);
}
