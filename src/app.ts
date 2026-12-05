import { Hono } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { fromD1, type Sql } from "./db";
import { toHieroglyphics } from "./japanese/convert";
import {
  DEV_SESSION_SECRET,
  FLASH_COOKIE,
  SESSION_COOKIE,
  openSession,
  parseFlash,
  sealSession,
  type FlashKind,
} from "./session";
import { validateBody } from "./validate";
import {
  PAGE_SIZE,
  loginPage,
  moreLink,
  notFoundPage,
  postsMarkup,
  timelinePage,
  type PostCard,
  type Viewer,
} from "./views";

export type Env = {
  DB: D1Database;
  ASSETS?: Fetcher;
  SESSION_SECRET?: string;
};

type Variables = {
  db: Sql;
  secret: string;
};

type AppOptions = {
  db?: Sql;
  secret?: string;
};

type CountRow = { favorite_count: number };
type PostRow = PostCard;

function randomPharaohId(): number {
  const buffer = new Uint32Array(1);
  crypto.getRandomValues(buffer);
  return (buffer[0] % 5) + 1;
}

function field(value: unknown): string {
  if (typeof value === "string") return value;
  if (Array.isArray(value) && typeof value[0] === "string") return value[0];
  return "";
}

function pageNumber(value: string | undefined): number {
  const page = Number(value);
  if (!Number.isInteger(page) || page < 1) return 1;
  return page;
}

function secureCookie(url: string): boolean {
  return new URL(url).protocol === "https:";
}

async function loadPosts(db: Sql, page: number): Promise<{ posts: PostRow[]; nextPage: number | null }> {
  const offset = (page - 1) * PAGE_SIZE;
  const rows = await db.all<PostRow>(
    `SELECT p.id, p.hieroglyphics, u.name AS user_name, u.avatar AS user_avatar,
            (SELECT COUNT(*) FROM favorites f WHERE f.post_id = p.id) AS favorite_count
     FROM posts p
     JOIN users u ON u.id = p.user_id
     ORDER BY p.id DESC
     LIMIT ? OFFSET ?`,
    PAGE_SIZE + 1,
    offset,
  );
  const hasMore = rows.length > PAGE_SIZE;
  return {
    posts: hasMore ? rows.slice(0, PAGE_SIZE) : rows,
    nextPage: hasMore ? page + 1 : null,
  };
}

export function createApp(options: AppOptions = {}) {
  const app = new Hono<{ Bindings: Env; Variables: Variables }>();

  app.use("*", async (c, next) => {
    const path = new URL(c.req.url).pathname;
    const assets = c.env?.ASSETS;
    if (assets && /\.[a-z0-9]+$/i.test(path)) {
      return assets.fetch(c.req.raw);
    }
    c.set("db", options.db ?? fromD1(c.env.DB));
    c.set("secret", options.secret ?? c.env.SESSION_SECRET ?? DEV_SESSION_SECRET);
    await next();
  });

  async function viewer(c: {
    get: (key: "db" | "secret") => Sql | string;
    req: { header: (name: string) => string | undefined };
  }): Promise<Viewer | null> {
    const token = getCookie(c as never, SESSION_COOKIE);
    const userId = await openSession(token, c.get("secret") as string);
    if (!userId) return null;
    const row = await (c.get("db") as Sql).get<Viewer>(
      "SELECT id, name, avatar FROM users WHERE id = ?",
      userId,
    );
    return row ?? null;
  }

  function remember(c: Parameters<typeof setCookie>[0], kind: FlashKind) {
    setCookie(c, FLASH_COOKIE, kind, {
      httpOnly: true,
      sameSite: "Lax",
      path: "/",
      secure: secureCookie(c.req.url),
      maxAge: 30,
    });
  }

  app.get("/login", async (c) => {
    if (await viewer(c)) return c.redirect("/", 303);
    c.header("Cache-Control", "no-store");
    return c.html(loginPage(new URL(c.req.url).origin));
  });

  app.post("/login", async (c) => {
    const current = await viewer(c);
    const userId = current?.id ?? randomPharaohId();
    setCookie(c, SESSION_COOKIE, await sealSession(userId, c.get("secret")), {
      httpOnly: true,
      sameSite: "Lax",
      path: "/",
      secure: secureCookie(c.req.url),
      maxAge: 60 * 60 * 24 * 30,
    });
    return c.redirect("/", 303);
  });

  app.post("/logout", async (c) => {
    deleteCookie(c, SESSION_COOKIE, { path: "/" });
    return c.redirect("/login", 303);
  });

  app.get("/", async (c) => {
    const user = await viewer(c);
    if (!user) return c.redirect("/login", 303);
    const page = pageNumber(c.req.query("page"));
    const { posts, nextPage } = await loadPosts(c.get("db"), page);
    const origin = new URL(c.req.url).origin;
    c.header("Cache-Control", "no-store");
    if (c.req.query("partial") === "1") {
      return c.html(`${postsMarkup(posts, `${origin}/`)}${moreLink(nextPage)}`);
    }
    const flash = parseFlash(getCookie(c, FLASH_COOKIE));
    if (flash) deleteCookie(c, FLASH_COOKIE, { path: "/" });
    return c.html(timelinePage({ origin, user, flash, posts, nextPage }));
  });

  app.post("/posts", async (c) => {
    const user = await viewer(c);
    if (!user) return c.redirect("/login", 303);
    const body = field((await c.req.parseBody())["body"]).replaceAll("\r\n", "\n");
    if (validateBody(body)) {
      remember(c, "danger");
      return c.redirect("/", 303);
    }
    await c.get("db").run(
      "INSERT INTO posts (body, hieroglyphics, user_id) VALUES (?, ?, ?)",
      body,
      toHieroglyphics(body),
      user.id,
    );
    remember(c, "success");
    return c.redirect("/", 303);
  });

  app.post("/favorites", async (c) => {
    const user = await viewer(c);
    if (!user) return c.redirect("/login", 303);
    const postId = field((await c.req.parseBody())["post_id"]);
    if (!/^\d+$/.test(postId)) return c.text("not found", 404);
    const post = await c.get("db").get<{ id: number }>("SELECT id FROM posts WHERE id = ?", Number(postId));
    if (!post) return c.text("not found", 404);
    await c.get("db").run("INSERT INTO favorites (user_id, post_id) VALUES (?, ?)", user.id, post.id);
    const row = await c.get("db").get<CountRow>(
      "SELECT COUNT(*) AS favorite_count FROM favorites WHERE post_id = ?",
      post.id,
    );
    const count = Number(row?.favorite_count ?? 0);
    if (c.req.header("X-Requested-With") === "fetch") return c.text(String(count));
    return c.redirect("/", 303);
  });

  app.notFound(async (c) => {
    const user = await viewer(c);
    c.header("Cache-Control", "no-store");
    return c.html(notFoundPage(new URL(c.req.url).origin, user), 404);
  });

  return app;
}
