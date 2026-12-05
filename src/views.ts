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

function flashAlert(flash: FlashKind | null): string {
  if (!flash) return "";
  const message = flash === "success" ? FLASH_SUCCESS : FLASH_DANGER;
  return `<div class="alert alert-${flash}">${escapeHtml(message)}</div>`;
}

function postItem(post: PostCard, pageUrl: string): string {
  const share = `https://twitter.com/share?url=${encodeURIComponent(pageUrl)}&text=${encodeURIComponent(post.hieroglyphics)}`;
  return `<li id="micropost-${post.id}">
    <img src="${escapeHtml(post.user_avatar)}" width="50" height="50" alt="">
    <span class="user">@${escapeHtml(post.user_name)}
      <a class="btn btn-default text-right" href="${escapeHtml(share)}" target="_blank" rel="noopener noreferrer"><i class="fab fa-twitter" style="color:#3399FF;"></i></a>
    </span>
    <span class="content">${escapeHtml(post.hieroglyphics)}</span>
    <span class="favarite">
      <form method="post" action="/favorites" data-favorite>
        <input type="hidden" name="post_id" value="${post.id}">
        <button type="submit" class="btn btn-link p-0" aria-label="favorite"><i class="fas fa-cat"></i></button>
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
    <summary><img src="${escapeHtml(user.avatar)}" class="rounded-circle" width="32" height="32" alt="${escapeHtml(user.name)}"></summary>
    <div class="logout-panel">
      <form method="post" action="/logout">
        <button type="submit" class="btn btn-link"><i class="fas fa-dungeon"></i> 𓃭𓍯𓎼𓍯𓅱𓏏</button>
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
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/twitter-bootstrap/4.6.2/css/bootstrap.min.css">
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/5.15.4/css/all.min.css">
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP&family=Noto+Sans+Egyptian+Hieroglyphs&display=swap">
  <link rel="stylesheet" href="/app.css">
</head>
<body>
  <nav class="navbar navbar-expand-md navbar-dark fixed-top bg-dark">
    <div class="navbar-brand">hieroglitter</div>
    ${options.user ? logoutMenu(options.user) : ""}
  </nav>
  <div class="container mb-5 pb-5">
    ${options.main}
  </div>
  <script src="/app.js"></script>
</body>
</html>`;
}

export function loginPage(origin: string): string {
  const main = `<div class="container-fluid mx-auto pt-3" style="background-color:#F5F5F5">
    <div class="mb-3">
      <h3>こんにちはファラオ</h3>
      <p>𓏏𓎛𓇋𓋴 𓇋𓋴 𓄿 𓃀𓍯𓄿𓂋𓂧 𓆑𓍯𓂋 𓏤𓎛𓄿𓂋𓄿𓍯𓎛</p>
      <h3>使い方</h3>
      <p>𓏏𓅱𓇋𓇋𓏏 𓏏𓎛𓇋 𓂧𓄿𓇋𓃭𓇋 𓃭𓇋𓆑𓇋 𓍯𓆑 𓏏𓎛𓇋 𓏤𓎛𓄿𓂋𓄿𓍯𓎛</p>
      <p>𓇋𓏏 𓇋𓋴 𓄿𓅱𓏏𓍯𓅓𓄿𓏏𓇋𓎡𓄿𓃭𓃭𓇋 𓎡𓍯𓈖𓆑𓇋𓂋𓏏𓇋𓂧 𓏏𓍯 𓎛𓇋𓇋𓂋𓍯𓎼𓃭𓇋𓏤𓎛𓋴 𓄿𓈖𓂧 𓏤𓍯𓋴𓏏𓇋𓂧</p>
      <p>𓏤𓂋𓇋𓋴𓋴 𓏏𓎛𓇋 𓎡𓄿𓏏 𓃀𓅱𓏏𓏏𓍯𓈖 𓍯𓈖 𓄿 𓎼𓍯𓍯𓂧 𓏤𓍯𓋴𓏏 𓄿𓈖𓂧 𓏏𓇋𓃭𓃭 𓏤𓎛𓄿𓂋𓄿𓍯𓎛 𓅱𓎛𓄿𓏏 𓇋𓍯𓅱 𓃭𓇋𓎡𓇋</p>
      <h3>ファラオの方はこちら</h3>
      <form method="post" action="/login">
        <button type="submit" class="btn btn-primary my-2">𓏤𓎛𓄿𓂋𓄿𓍯𓎛𓃭𓍯𓎼𓇋𓈖</button>
      </form>
      <h3>平民はこちら</h3>
      <a href="https://www.google.com/" class="my-2">ファラオになる方法を調べる</a>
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
  const main = `<div class="container-fluid mx-auto pt-3" style="background-color:#F5F5F5">
    <div class="mb-3">
      ${flashAlert(options.flash)}
      <form method="post" action="/posts">
        <div class="form-group col" style="border:solid 1px #DDDDDD">
          <label for="post_body">𓃀𓍯𓂧𓇋</label>
          <textarea id="post_body" name="body" class="form-control" placeholder="𓏤𓃭𓊃 𓅱𓂋𓇋𓏏𓇋 𓃀𓇋 𓄿𓃭𓏤𓎛𓄿𓃀𓇋𓏏 𓍯𓂋 𓆓𓄿𓏤𓄿𓈖𓇋𓋴𓇋" style="border:none"></textarea>
          <div class="text-right">
            <button type="submit" class="btn btn-primary mt-2" style="border-style:none;"><i class="fas fa-people-carry"></i> 𓋴𓇋𓈖𓂧</button>
          </div>
        </div>
      </form>
    </div>
    <div class="mb-3">
      <ol class="posts" id="post-pagenate">
        ${postsMarkup(options.posts, pageUrl)}
      </ol>
      ${moreLink(options.nextPage)}
    </div>
  </div>`;
  return layout({ origin: options.origin, user: options.user, flash: options.flash, main });
}

export function notFoundPage(origin: string, user: Viewer | null): string {
  const main = `<div class="container-fluid mx-auto pt-3" style="background-color:#F5F5F5"><p>その石板は見つかりません。</p></div>`;
  return layout({ origin, user, flash: null, main });
}
