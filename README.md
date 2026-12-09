# hieroglitter

ファラオがヒエログリフで近況を書き込む小さな SNS です。日本語かアルファベットで投稿すると、ヒエログリフに変換されてタイムラインに並びます。

## 構成

Rails と PostgreSQL をやめ、次の構成に置き換えています。使う Cloudflare の機能は Workers、D1、静的アセットだけです。

- [Hono](https://hono.dev/) を Cloudflare Workers で動かす
- 投稿・ユーザー・いいねは Cloudflare D1（SQLite）
- 画像、CSS、ヒエログリフ用のフォントは Workers の静的アセット
- ログインはパスワードなし。ボタンを押すと 5 人のファラオの誰かになる

ページの表示に必要なものは同じオリジンから配信します。見た目は Bootstrap を使わず、以前の画面（砂色の背景、暗いバー、幅 700px の欄、青いボタン）を自前の CSS で再現しています。日本語は端末のフォント、ヒエログリフは同梱の Noto Sans Egyptian Hieroglyphs（SIL Open Font License）です。共有ボタンを押したときだけ X を開きます。

## 料金

Workers Paid の月額 5 ドルに収める前提です。静的アセットへのリクエストは無料で、Worker が動くのは HTML と投稿のときだけです。画像や CSS のために Worker を起動しないよう、`run_worker_first` は入れていません。1 リクエストの CPU は 200 ミリ秒で打ち切ります。

Paid に含まれる範囲は、リクエスト 1000 万回、CPU 3000 万ミリ秒、D1 の読み取り 250 億行、書き込み 5000 万行、保存 5 GB です。このアプリの画面表示と投稿は、その範囲に収まる使い方です。

請求を 5 ドルで止めるには、Cloudflare のダッシュボードで Workers の追加課金の上限を 0 ドルにしてください。上限に達すると新しい呼び出しは止まり、サブスクリプションの 5 ドルを超えません。

## 日本語の変換

Yahoo のルビ振り API は終了しているので、外部 API は使っていません。Worker の中で次の順に変換します。

1. 漢字をひらがなにする。辞書は [JMdict](https://www.edrdg.org/jmdict/j_jmdict.html) の常用語と、常用漢字の音訓です。データは [EDRDG](https://www.edrdg.org/edrdg/licence.html) の CC BY-SA 4.0 です。
2. 仮名を 1 文字ずつローマ字にする。小さい「ょ」などは、以前の miyabi 0.1.1 と同じく読みから落とします。
3. アルファベットをヒエログリフにする。対応は pharaoh_lang と同じです。

辞書で読めない漢字は消さずに、人・女・ホルスの目・牛・魚・スカラベ・太陽・アンクのどれか 1 文字に置き換えます。どれになるかは文字コードで決まるので、同じ漢字はいつも同じ記号です。

辞書を作り直すときは `npm run dict:build` を実行します。

## ローカル

Node.js 26 の LTS（26.14.0 以降）を使います。22 は保守期間で、20 はサポートが終わっています。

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

`SESSION_SECRET` が無いときは開発用の固定値で署名します。本番では必ず secret を設定してください。デプロイ後は、Workers の追加課金の上限を 0 ドルにしてください。
