# hieroglitter

ファラオがヒエログリフで近況を書き込む小さな SNS です。日本語かアルファベットで投稿すると、ヒエログリフに変換されてタイムラインに並びます。

## 構成

Rails と PostgreSQL をやめ、次の構成に置き換えています。

- [Hono](https://hono.dev/) を Cloudflare Workers で動かす
- 投稿・ユーザー・いいねは Cloudflare D1（SQLite）
- 画像と CSS は Workers の静的アセット
- ログインはパスワードなし。ボタンを押すと 5 人のファラオの誰かになる

## 日本語の変換

Yahoo のルビ振り API は終了しているので、外部 API は使っていません。Worker の中で次の順に変換します。

1. 漢字をひらがなにする。辞書は [JMdict](https://www.edrdg.org/jmdict/j_jmdict.html) の常用語と、常用漢字の音訓です。データは [EDRDG](https://www.edrdg.org/edrdg/licence.html) の CC BY-SA 4.0 です。
2. 仮名を 1 文字ずつローマ字にする。小さい「ょ」などは、以前の miyabi 0.1.1 と同じく読みから落とします。
3. アルファベットをヒエログリフにする。対応は pharaoh_lang と同じです。

辞書を作り直すときは `npm run dict:build` を実行します。

## ローカル

```bash
npm install
npm run db:migrate
npm run dev
```

ブラウザで http://localhost:8787 を開きます。

## デプロイ

```bash
npx wrangler d1 create hieroglitter
```

表示された `database_id` を `wrangler.jsonc` に書き、セッション用の秘密を置いてから反映します。

```bash
npx wrangler secret put SESSION_SECRET
npm run db:migrate:remote
npm run deploy
```

`SESSION_SECRET` が無いときは開発用の固定値で署名します。本番では必ず secret を設定してください。
