/**
 * JMdict（常用語）と常用漢字の読みから、漢字→ひらがな辞書を作る。
 *
 * 入力（無ければ scripts/.cache にダウンロードする）:
 *   jmdict-eng-common-3.6.2.json
 *   kanji-joyo.json
 *
 * 出典は Electronic Dictionary Research and Development Group (EDRDG)。
 * 辞書データは CC BY-SA 4.0。https://www.edrdg.org/edrdg/licence.html
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const cacheDir = path.join(root, "scripts/.cache");
const jmdictPath = path.join(cacheDir, "jmdict-eng-common-3.6.2.json");
const kanjiPath = path.join(cacheDir, "kanji-joyo.json");

async function ensureSources() {
  fs.mkdirSync(cacheDir, { recursive: true });
  if (!fs.existsSync(kanjiPath)) {
    const response = await fetch(
      "https://raw.githubusercontent.com/jkindrix/japanese-language-data/main/data/core/kanji-joyo.json",
    );
    if (!response.ok) throw new Error(`kanji download failed: ${response.status}`);
    fs.writeFileSync(kanjiPath, Buffer.from(await response.arrayBuffer()));
  }
  if (!fs.existsSync(jmdictPath)) {
    const response = await fetch(
      "https://github.com/scriptin/jmdict-simplified/releases/download/3.6.2%2B20261201004531/jmdict-eng-common-3.6.2%2B20261201004531.json.tgz",
    );
    if (!response.ok) throw new Error(`jmdict download failed: ${response.status}`);
    const archive = path.join(cacheDir, "jmdict-common.tgz");
    fs.writeFileSync(archive, Buffer.from(await response.arrayBuffer()));
    const { execFileSync } = await import("node:child_process");
    execFileSync("tar", ["-xzf", archive, "-C", cacheDir]);
  }
}

await ensureSources();

const RARE_READING_TAGS = new Set(["sk", "ik", "ok", "rk", "rK", "oK", "io"]);
const PARTICLES = new Set(
  "は が を に へ で と も の や ね よ か わ ぞ さ ぜ ば て し".split(" "),
);

const HAN = /\p{Script=Han}/u;
const KANA = /[ぁ-んァ-ン]/;

function hasKanji(text) {
  return HAN.test(text);
}

function isParticleSuffix(surface) {
  const match = surface.match(/^(\p{Script=Han}+)([ぁ-んー]+)$/u);
  if (!match) return false;
  return PARTICLES.has(match[2]);
}

function pickReading(kanaList, surface) {
  const applicable = kanaList.filter(
    (kana) =>
      kana.appliesToKanji?.includes("*") ||
      kana.appliesToKanji?.includes(surface),
  );
  const ranked = [
    applicable.filter(
      (kana) => kana.common && !kana.tags?.some((tag) => RARE_READING_TAGS.has(tag)),
    ),
    applicable.filter((kana) => !kana.tags?.some((tag) => RARE_READING_TAGS.has(tag))),
    applicable,
  ];
  for (const pool of ranked) {
    if (pool.length > 0) return pool[0].text;
  }
  return null;
}

function addStem(surface, reading, words) {
  let currentSurface = surface;
  let currentReading = reading;
  while (currentSurface.length > 1 && currentReading.length > 1) {
    const surfaceTail = currentSurface.at(-1);
    const readingTail = currentReading.at(-1);
    if (surfaceTail !== readingTail || !/[ぁ-ん]/.test(surfaceTail)) break;
    const nextSurface = currentSurface.slice(0, -1);
    const nextReading = currentReading.slice(0, -1);
    if (/^\p{Script=Han}+$/u.test(nextSurface)) break;
    currentSurface = nextSurface;
    currentReading = nextReading;
    if (!words.has(currentSurface)) words.set(currentSurface, currentReading);
  }
}

function loadWords() {
  const data = JSON.parse(fs.readFileSync(jmdictPath, "utf8"));
  const words = new Map();
  const entries = [];
  for (const word of data.words) {
    for (const kanji of word.kanji ?? []) {
      if (!kanji.common) continue;
      if (kanji.tags?.includes("sK")) continue;
      if (!hasKanji(kanji.text)) continue;
      if (isParticleSuffix(kanji.text)) continue;
      if (kanji.text.length > 16) continue;
      const reading = pickReading(word.kana ?? [], kanji.text);
      if (!reading || !KANA.test(reading)) continue;
      entries.push([kanji.text, reading]);
    }
  }
  entries.sort((a, b) => b[0].length - a[0].length || a[0].localeCompare(b[0], "ja"));
  for (const [surface, reading] of entries) {
    if (!words.has(surface)) words.set(surface, reading);
  }
  for (const [surface, reading] of [...words.entries()]) {
    addStem(surface, reading, words);
  }
  const overrides = [
    ["今日", "きょう"],
    ["天気", "てんき"],
    ["日本", "にほん"],
    ["東京", "とうきょう"],
  ];
  for (const [surface, reading] of overrides) words.set(surface, reading);
  return words;
}

function loadKanji() {
  const data = JSON.parse(fs.readFileSync(kanjiPath, "utf8"));
  const lines = [];
  for (const kanji of data.kanji) {
    const on = (kanji.readings?.on ?? [])
      .map((reading) => reading.replace(/[^ァ-ヶー]/g, ""))
      .filter(Boolean);
    const kun = (kanji.readings?.kun ?? [])
      .map((reading) => reading.replace(/[^\u3041-\u3096.\-]/g, ""))
      .filter((reading) => /[ぁ-ん]/.test(reading));
    if (on.length === 0 && kun.length === 0) continue;
    lines.push(`${kanji.character}\t${on.join(",")}\t${kun.join(",")}`);
  }
  return lines;
}

const words = loadWords();
const kanjiLines = loadKanji();
const wordLines = [...words.entries()]
  .sort((a, b) => a[0].localeCompare(b[0], "ja"))
  .map(([surface, reading]) => `${surface} ${reading}`);

const outDir = path.join(root, "src/dict");
fs.mkdirSync(outDir, { recursive: true });
const header = `// この辞書データは EDRDG の JMdict / KANJIDIC2 に基づく。
// CC BY-SA 4.0。https://www.edrdg.org/edrdg/licence.html
// 再配布・改変する場合は同じライセンスを維持すること。
`;
fs.writeFileSync(
  path.join(outDir, "generated.ts"),
  `${header}export const WORD_DICTIONARY = ${JSON.stringify(wordLines.join("\n"))};\nexport const KANJI_DICTIONARY = ${JSON.stringify(kanjiLines.join("\n"))};\n`,
);
const bytes = fs.statSync(path.join(outDir, "generated.ts")).size;
console.log(`words ${words.size} kanji ${kanjiLines.length} bytes ${bytes}`);
