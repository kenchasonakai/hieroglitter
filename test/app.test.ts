import { readFileSync } from "node:fs";
import * as sqlite from "node:sqlite";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app";
import type { Sql } from "../src/db";
import { FLASH_DANGER, FLASH_SUCCESS } from "../src/copy";
import { BLANK_HIEROGLYPH, toHieroglyphics } from "../src/japanese/convert";

class CookieJar {
  private values = new Map<string, string>();

  store(response: Response) {
    for (const cookie of response.headers.getSetCookie()) {
      const [pair] = cookie.split(";");
      const separator = pair.indexOf("=");
      const name = pair.slice(0, separator).trim();
      const value = pair.slice(separator + 1).trim();
      if (!value || /max-age=0/i.test(cookie)) this.values.delete(name);
      else this.values.set(name, value);
    }
  }

  header(): string {
    return [...this.values].map(([name, value]) => `${name}=${value}`).join("; ");
  }
}

type SqliteConnection = {
  exec(source: string): void;
  prepare(sql: string): {
    all(...params: unknown[]): unknown[];
    get(...params: unknown[]): unknown;
    run(...params: unknown[]): unknown;
  };
};

function openDatabase(): SqliteConnection {
  const api = sqlite as typeof sqlite & {
    Database?: new (path: string) => SqliteConnection;
  };
  const Constructor = api.Database ?? sqlite.DatabaseSync;
  return new Constructor(":memory:");
}

function createTestDb(): Sql {
  const database = openDatabase();
  database.exec("PRAGMA foreign_keys = ON");
  database.exec(readFileSync(new URL("../migrations/0001_init.sql", import.meta.url), "utf8"));
  return {
    async all(query, ...params) {
      return database.prepare(query).all(...params) as never[];
    },
    async get(query, ...params) {
      return database.prepare(query).get(...params) as never;
    },
    async run(query, ...params) {
      database.prepare(query).run(...params);
    },
  };
}

function appWith(db: Sql) {
  return createApp({ db, secret: "test-secret" });
}

async function send(app: ReturnType<typeof createApp>, jar: CookieJar, path: string, init?: RequestInit) {
  const headers = new Headers(init?.headers);
  const cookie = jar.header();
  if (cookie) headers.set("cookie", cookie);
  const response = await app.request(path, { ...init, headers });
  jar.store(response);
  return response;
}

async function follow(app: ReturnType<typeof createApp>, jar: CookieJar, path: string, init?: RequestInit) {
  const response = await send(app, jar, path, init);
  if (![301, 302, 303, 307, 308].includes(response.status)) return response;
  const location = response.headers.get("location");
  if (!location) return response;
  return follow(app, jar, location);
}

function form(path: string, fields: Record<string, string>, extra?: HeadersInit): RequestInit {
  return {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", ...Object.fromEntries(new Headers(extra)) },
    body: new URLSearchParams(fields).toString(),
  };
}

describe("タイムライン", () => {
  let db: Sql;
  let app: ReturnType<typeof createApp>;
  let jar: CookieJar;

  beforeEach(async () => {
    db = createTestDb();
    app = appWith(db);
    jar = new CookieJar();
    const page = await follow(app, jar, "/login", { method: "POST" });
    expect(page.status).toBe(200);
    expect(await page.text()).toContain("post_body");
  });

  it("ログイン前に案内を表示する", async () => {
    const guest = new CookieJar();
    const page = await follow(app, guest, "/login");
    const html = await page.text();
    expect(html).toContain("こんにちはファラオ");
    expect(html).toContain("𓏤𓎛𓄿𓂋𓄿𓍯𓎛𓃭𓍯𓎼𓇋𓈖");
  });

  it("OGPとTwitterの大きいカード用のメタタグを出力する", async () => {
    const guest = new CookieJar();
    const html = await (await follow(app, guest, "/login")).text();
    expect(html).toContain('<meta name="twitter:card" content="summary_large_image">');
    expect(html).toMatch(/<meta property="og:image" content="https?:\/\/[^"]+\/og\.png\?v=\d+">/);
    expect(html).toMatch(/<meta name="twitter:image" content="https?:\/\/[^"]+\/og\.png\?v=\d+">/);
    expect(html).toContain('<meta property="og:image:width" content="1200">');
    expect(html).toContain('<meta property="og:image:height" content="630">');
    expect(readFileSync("public/og.png").subarray(0, 4).toString("hex")).toBe("89504e47");
    expect(html).toContain('<link rel="icon" href="/favicon.ico"');
    expect(html).toContain('<link rel="apple-touch-icon" href="/apple-touch-icon.png">');
    expect(readFileSync("public/favicon.ico").subarray(0, 4).toString("hex")).toBe("00000100");
    expect(readFileSync("public/apple-touch-icon.png").subarray(0, 4).toString("hex")).toBe("89504e47");
  });

  it("ログインしていないとログイン画面へ戻す", async () => {
    const guest = new CookieJar();
    const response = await send(app, guest, "/");
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe("/login");
  });

  it("日本語の投稿をヒエログリフで表示する", async () => {
    const page = await follow(app, jar, "/posts", form("/posts", { body: "今日はいい天気" }));
    const html = await page.text();
    expect(html).toContain(FLASH_SUCCESS);
    expect(html).toContain(toHieroglyphics("今日はいい天気"));
  });

  it("辞書にない漢字だけの投稿も空にならずに表示する", async () => {
    const page = await follow(app, jar, "/posts", form("/posts", { body: "𠮷龍" }));
    const html = await page.text();
    expect(html).toContain(FLASH_SUCCESS);
    expect(html).toContain(toHieroglyphics("𠮷龍"));
    const saved = await db.get<{ hieroglyphics: string }>("SELECT hieroglyphics FROM posts");
    expect(saved?.hieroglyphics).toBe(toHieroglyphics("𠮷龍"));
    expect(saved?.hieroglyphics).not.toBe(BLANK_HIEROGLYPH);
  });

  it("数字と空文字は投稿できない", async () => {
    const numbers = await follow(app, jar, "/posts", form("/posts", { body: "123456" }));
    expect(await numbers.text()).toContain(FLASH_DANGER);
    const blank = await follow(app, jar, "/posts", form("/posts", { body: "" }));
    expect(await blank.text()).toContain(FLASH_DANGER);
    const count = await db.get<{ n: number }>("SELECT COUNT(*) AS n FROM posts");
    expect(Number(count?.n)).toBe(0);
  });

  it("猫のいいねが件数を増やす", async () => {
    await follow(app, jar, "/posts", form("/posts", { body: "こんにちは" }));
    const page = await follow(app, jar, "/");
    const html = await page.text();
    const postId = html.match(/name="post_id" value="(\d+)"/)?.[1];
    expect(postId).toBeTruthy();
    const response = await send(
      app,
      jar,
      "/favorites",
      form("/favorites", { post_id: postId ?? "" }, { "X-Requested-With": "fetch" }),
    );
    expect(response.status).toBe(200);
    expect(await response.text()).toBe("1");
  });

  it("ログアウトすると石板を書けなくなる", async () => {
    const response = await send(app, jar, "/logout", { method: "POST" });
    expect(response.status).toBe(303);
    const home = await send(app, jar, "/");
    expect(home.headers.get("location")).toBe("/login");
  });

  it("21件目は次のページに分かれる", async () => {
    for (let index = 0; index < 21; index += 1) {
      await db.run("INSERT INTO posts (body, hieroglyphics, user_id) VALUES (?, ?, 1)", `post${index}`, `glyph${index}`);
    }
    const first = await follow(app, jar, "/");
    const firstHtml = await first.text();
    expect(firstHtml).toContain("glyph20");
    expect(firstHtml).not.toContain("glyph0");
    expect(firstHtml).toContain('id="more-link"');
    const second = await follow(app, jar, "/?page=2&partial=1");
    const secondHtml = await second.text();
    expect(secondHtml).toContain("glyph0");
    expect(secondHtml).not.toContain("more-link");
  });
});
