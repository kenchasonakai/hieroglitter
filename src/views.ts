import { FLASH_DANGER, FLASH_SUCCESS } from "./copy";
import type { FlashKind } from "./session";

export const PAGE_SIZE = 20;

export type Viewer = {
  id: number;
  name: string;
  avatar: string;
};

export type PostCard = {
  id: number;
  hieroglyphics: string;
  user_name: string;
  user_avatar: string;
  favorite_count: number;
};

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function icon(path: string): string {
  return `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`;
}

const ICONS = {
  send: icon(
    `<path fill="currentColor" d="M3 11h11V8l7 4-7 4v-3H3v-2zm2 8v-2h4v2H5zm8 0v-2h2v2h-2z"/>`,
  ),
  share: icon(
    `<path fill="#1d9bf0" d="M8 6c1.5 1.2 3.2 2 5.2 2V5l6 5.2-6 5.3v-3.1c-3.2-.2-5.6 1-7.6 3.2.6-3.2 2.2-6.2 2.4-9.6z"/>`,
  ),
  cat: icon(
    `<path fill="currentColor" d="M5 11 8 4l2 5h4l2-5 3 7c1 4-1 8-7 8s-8-4-7-8zm4.2 3.2a1.2 1.2 0 1 0 0-2.4 1.2 1.2 0 0 0 0 2.4zm5.6 0a1.2 1.2 0 1 0 0-2.4 1.2 1.2 0 0 0 0 2.4zM9 16h6l-1 1.5h-4z"/>`,
  ),
  door: icon(
    `<path fill="none" stroke="currentColor" stroke-width="2" d="M6 4h8v16H6zM14 12h5m-2-2 2 2-2 2"/>`,
  ),
};

function flashAlert(flash: FlashKind | null): string {
  if (!flash) return "";
  const message = flash === "success" ? FLASH_SUCCESS : FLASH_DANGER;
  const kind = flash === "success" ? "notice-ok" : "notice-bad";
  return `<div class="notice ${kind}">${escapeHtml(message)}</div>`;
}

function postItem(post: PostCard, pageUrl: string): string {
  const share = `https://twitter.com/share?url=${encodeURIComponent(pageUrl)}&text=${encodeURIComponent(post.hieroglyphics)}`;
  return `<li id="micropost-${post.id}">
    <img src="${escapeHtml(post.user_avatar)}" width="50" height="50" alt="">
    <span class="post-user">@${escapeHtml(post.user_name)}
      <a class="icon-button" href="${escapeHtml(share)}" target="_blank" rel="noopener noreferrer">${ICONS.share}</a>
    </span>
    <span class="post-text">${escapeHtml(post.hieroglyphics)}</span>
    <span class="favarite">
      <form method="post" action="/favorites" data-favorite>
        <input type="hidden" name="post_id" value="${post.id}">
        <button type="submit" class="icon-button" aria-label="favorite">${ICONS.cat}</button>
        <span id="favorite-${post.id}" data-count>(${post.favorite_count})</span>
      </form>
    </span>
  </li>`;
}

export function postsMarkup(posts: PostCard[], pageUrl: string): string {
  return posts.map((post) => postItem(post, pageUrl)).join("");
}

export function moreLink(nextPage: number | null): string {
  if (!nextPage) return "";
  return `<a href="/?page=${nextPage}" class="more-link" id="more-link">𓋴𓎛𓍯𓅱 𓅓𓍯𓂋𓇋</a>`;
}

function logoutMenu(user: Viewer): string {
  return `<details class="logout-menu">
    <summary><img src="${escapeHtml(user.avatar)}" class="avatar" alt="${escapeHtml(user.name)}"></summary>
    <div class="logout-panel">
      <form method="post" action="/logout">
        <button type="submit" class="menu-button">${ICONS.door} 𓃭𓍯𓎼𓍯𓅱𓏏</button>
      </form>
    </div>
  </details>`;
}

function layout(options: {
  origin: string;
  user: Viewer | null;
  flash: FlashKind | null;
  main: string;
}): string {
  const image = `${options.origin}/rosetta_stone.png`;
  const description = "𓇋𓈖𓆑𓍯𓂋𓅓𓄿𓏏𓇋𓍯𓈖 𓋴𓎛𓄿𓂋𓇋𓈖𓎼 𓄿𓏤𓏤 𓆑𓍯𓂋 𓏤𓎛𓄿𓂋𓄿𓍯𓎛";
  return `<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no">
  <title>Hieroglitter</title>
  <meta name="twitter:card" content="summary">
  <meta name="twitter:site" content="hieroglitter">
  <meta property="og:url" content="${escapeHtml(options.origin)}">
  <meta property="og:title" content="hieroglitter">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:image" content="${escapeHtml(image)}">
  <link rel="stylesheet" href="/app.css">
</head>
<body>
  <header class="topbar">
    <div class="topbar-name">hieroglitter</div>
    ${options.user ? logoutMenu(options.user) : ""}
  </header>
  <div class="page">
    ${options.main}
  </div>
  <script src="/app.js"></script>
</body>
</html>`;
}

export function loginPage(origin: string): string {
  const main = `<div class="sheet">
    <div>
      <h3>こんにちはファラオ</h3>
      <p>𓏏𓎛𓇋𓋴 𓇋𓋴 𓄿 𓃀𓍯𓄿𓂋𓂧 𓆑𓍯𓂋 𓏤𓎛𓄿𓂋𓄿𓍯𓎛</p>
      <h3>使い方</h3>
      <p>𓏏𓅱𓇋𓇋𓏏 𓏏𓎛𓇋 𓂧𓄿𓇋𓃭𓇋 𓃭𓇋𓆑𓇋 𓍯𓆑 𓏏𓎛𓇋 𓏤𓎛𓄿𓂋𓄿𓍯𓎛</p>
      <p>𓇋𓏏 𓇋𓋴 𓄿𓅱𓏏𓍯𓅓𓄿𓏏𓇋𓎡𓄿𓃭𓃭𓇋 𓎡𓍯𓈖𓆑𓇋𓂋𓏏𓇋𓂧 𓏏𓍯 𓎛𓇋𓇋𓂋𓍯𓎼𓃭𓇋𓏤𓎛𓋴 𓄿𓈖𓂧 𓏤𓍯𓋴𓏏𓇋𓂧</p>
      <p>𓏤𓂋𓇋𓋴𓋴 𓏏𓎛𓇋 𓎡𓄿𓏏 𓃀𓅱𓏏𓏏𓍯𓈖 𓍯𓈖 𓄿 𓎼𓍯𓍯𓂧 𓏤𓍯𓋴𓏏 𓄿𓈖𓂧 𓏏𓇋𓃭𓃭 𓏤𓎛𓄿𓂋𓄿𓍯𓎛 𓅱𓎛𓄿𓏏 𓇋𓍯𓅱 𓃭𓇋𓎡𓇋</p>
      <h3>ファラオの方はこちら</h3>
      <form method="post" action="/login">
        <button type="submit" class="submit">𓏤𓎛𓄿𓂋𓄿𓍯𓎛𓃭𓍯𓎼𓇋𓈖</button>
      </form>
      <h3>平民はこちら</h3>
      <a class="quiet-link" href="https://www.google.com/">ファラオになる方法を調べる</a>
    </div>
  </div>`;
  return layout({ origin, user: null, flash: null, main });
}

export function timelinePage(options: {
  origin: string;
  user: Viewer;
  flash: FlashKind | null;
  posts: PostCard[];
  nextPage: number | null;
}): string {
  const pageUrl = `${options.origin}/`;
  const main = `<div class="sheet">
    <div>
      ${flashAlert(options.flash)}
      <form method="post" action="/posts">
        <div class="composer">
          <label for="post_body">𓃀𓍯𓂧𓇋</label>
          <textarea id="post_body" name="body" placeholder="𓏤𓃭𓊃 𓅱𓂋𓇋𓏏𓇋 𓃀𓇋 𓄿𓃭𓏤𓎛𓄿𓃀𓇋𓏏 𓍯𓂋 𓆓𓄿𓏤𓄿𓈖𓇋𓋴𓇋"></textarea>
          <div class="actions">
            <button type="submit" class="submit">${ICONS.send} 𓋴𓇋𓈖𓂧</button>
          </div>
        </div>
      </form>
    </div>
    <div>
      <ol class="posts" id="post-pagenate">
        ${postsMarkup(options.posts, pageUrl)}
      </ol>
      ${moreLink(options.nextPage)}
    </div>
  </div>`;
  return layout({ origin: options.origin, user: options.user, flash: options.flash, main });
}

export function notFoundPage(origin: string, user: Viewer | null): string {
  const main = `<div class="sheet"><p>その石板は見つかりません。</p></div>`;
  return layout({ origin, user, flash: null, main });
}
