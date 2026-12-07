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
  carry: icon(
    `<circle cx="5.2" cy="6.2" r="1.7" fill="currentColor"/><circle cx="18.8" cy="6.2" r="1.7" fill="currentColor"/><path fill="currentColor" d="M3.2 9.1h4.3l.5 8.2H3.4zm13.3 0h4.3l-.3 8.2h-4.6zM1.6 8.2h20.8v2H1.6z"/><path fill="currentColor" d="M7.2 7.4h9.6v2.6H7.2z"/>`,
  ),
  share: icon(
    `<path fill="#1d9bf0" d="M21.2 6.2c-.6.3-1.3.5-2 .5.7-.4 1.2-1.1 1.5-1.9-.7.4-1.4.7-2.2.8a3.3 3.3 0 0 0-5.6 3c0 .3 0 .5.1.8-2.7-.1-5.1-1.4-6.7-3.4-.3.5-.4 1.1-.4 1.7 0 1.2.6 2.2 1.5 2.8-.5 0-1.1-.2-1.5-.4 0 1.6 1.1 3 2.7 3.3-.3.1-.6.1-.9.1l-.7-.1c.4 1.3 1.7 2.3 3.2 2.3A6.6 6.6 0 0 1 3 16.8a9.3 9.3 0 0 0 5 1.5c6.1 0 9.4-5 9.4-9.4v-.4c.6-.5 1.2-1 1.8-1.7z"/>`,
  ),
  cat: icon(
    `<path fill="currentColor" d="M4.2 11.2 7.6 3.8 10 8.2h4l2.4-4.4 3.4 7.4c1.3 1.5 2.1 3.2 2.1 5 0 3.6-2.8 6-6.6 6H8.7c-3.8 0-6.6-2.4-6.6-6 0-1.8.8-3.5 2.1-5zm3.3 2.4a1.35 1.35 0 1 0 .02 2.7 1.35 1.35 0 0 0-.02-2.7zm7.9 0a1.35 1.35 0 1 0 .02 2.7 1.35 1.35 0 0 0-.02-2.7zM8.6 17.2h6.8c-.5 1.2-1.7 1.9-3.4 1.9s-2.9-.7-3.4-1.9z"/>`,
  ),
  gate: icon(
    `<path fill="currentColor" d="M3 21V4h10v2.2H5.2V19H13V21H3zm9.2-9H18l-2.1-2.1 1.5-1.5L22 12l-4.6 4.6-1.5-1.5L18 13h-5.8z"/>`,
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
      <a class="icon-button share" href="${escapeHtml(share)}" target="_blank" rel="noopener noreferrer" aria-label="share">${ICONS.share}</a>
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
        <button type="submit" class="menu-button">${ICONS.gate} 𓃭𓍯𓎼𓍯𓅱𓏏</button>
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
  const image = `${options.origin}/og.png?v=2`;
  const description = "𓇋𓈖𓆑𓍯𓂋𓅓𓄿𓏏𓇋𓍯𓈖 𓋴𓎛𓄿𓂋𓇋𓈖𓎼 𓄿𓏤𓏤 𓆑𓍯𓂋 𓏤𓎛𓄿𓂋𓄿𓍯𓎛";
  return `<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no">
  <title>Hieroglitter</title>
  <meta name="description" content="${escapeHtml(description)}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Hieroglitter">
  <meta property="og:locale" content="ja_JP">
  <meta property="og:url" content="${escapeHtml(options.origin)}/">
  <meta property="og:title" content="Hieroglitter">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:image" content="${escapeHtml(image)}">
  <meta property="og:image:type" content="image/png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="Hieroglitter">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="Hieroglitter">
  <meta name="twitter:description" content="${escapeHtml(description)}">
  <meta name="twitter:image" content="${escapeHtml(image)}">
  <meta name="twitter:image:alt" content="Hieroglitter">
  <link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png">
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
            <button type="submit" class="submit">${ICONS.carry} 𓋴𓇋𓈖𓂧</button>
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
