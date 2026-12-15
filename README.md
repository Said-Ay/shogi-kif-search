# shogi-kif-search

[![Python 3.14](https://img.shields.io/badge/Python-3.14-3776AB?logo=python&logoColor=white)](backend/pyproject.toml)
[![TypeScript 6.0](https://img.shields.io/badge/TypeScript-6.0-3178C6?logo=typescript&logoColor=white)](frontend/package.json)
[![React 19](https://img.shields.io/badge/React-19-087EA4?logo=react&logoColor=61DAFB)](frontend/package.json)
[![FastAPI](https://img.shields.io/badge/FastAPI-008577?logo=fastapi&logoColor=white)](backend/pyproject.toml)
[![PostgreSQL 18](https://img.shields.io/badge/PostgreSQL-18-4169E1?logo=postgresql&logoColor=white)](compose.yaml)

[![バックエンドの CI](https://github.com/Said-Ay/shogi-kif-search/actions/workflows/backend.yaml/badge.svg?branch=main)](https://github.com/Said-Ay/shogi-kif-search/actions/workflows/backend.yaml)
[![フロントエンドの CI](https://github.com/Said-Ay/shogi-kif-search/actions/workflows/frontend.yaml/badge.svg?branch=main)](https://github.com/Said-Ay/shogi-kif-search/actions/workflows/frontend.yaml)
[![License: GPL-3.0-only](https://img.shields.io/badge/License-GPL--3.0--only-7254A3)](LICENSE)
[![76 手のサンプル棋譜で同一局面を検索](https://img.shields.io/badge/Sample_KIF-76_moves-B26A19)](#同一局面の検索を試す)

将棋の棋譜を再生しながら、同じ局面を通った別の対局を探せる Web アプリです。
登録した棋譜をまとめて検索し、その局面からの次の一手や対局の勝敗を比べられます。

[ローカルで起動する](#ローカルで起動する) ｜ [同一局面の検索を試す](#同一局面の検索を試す) ｜ [開発者向け情報](#開発者向け情報)

> [!IMPORTANT]
> 現在は手元の PC で 1 人で使うことを想定しています。
> ログイン機能がないため、アプリに接続できる人は誰でもすべての対局を閲覧できます。

## 同じ局面とみなす条件

**盤上の駒の配置、双方の持ち駒、手番**の 3 つがすべて一致すると、同じ局面とみなします。
そこに至るまでの手順や手数は問いません。
初期局面（0 手目）は検索対象外です。

下の例では、初手が違う 2 局が 6 手目に同じ局面になりました。
「表示中」の印が付いていない行を選ぶと、もう一方の対局を 6 手目から再生できます。

<p align="center">
  <img src="design/images/position-search.png" width="400" alt="6 手目の盤面と検索結果。同じ局面が 2 局に現れ、後手勝ちが 1 局、結果が不明の対局が 1 局。">
</p>

検索結果の一覧には、その局面が何手目に現れたかを表示します。
一覧の上には、該当する対局の勝敗の内訳（先手勝ち、後手勝ち、引き分け、不明）を表示します。
同じ対局で同じ局面が 2 回現れると、一覧には 2 行並びますが、勝敗の集計では 1 局と数えます。

## ローカルで起動する

Git、Docker Compose が使える Docker 環境、[uv](https://github.com/astral-sh/uv)、Node.js、npm を用意してください。
バックエンドには Python 3.14 系、フロントエンドの CI には Node.js 24 系を使っています。
PostgreSQL 18 は Docker で起動します。

### 1. 初回の接続設定

```bash
git clone https://github.com/Said-Ay/shogi-kif-search.git
cd shogi-kif-search
cp .env.example .env
```

初めてデータベースを起動する前に、リポジトリ直下の `.env` を開き、次の 2 か所に同じパスワードを設定してください。

| 設定項目 | 置き換える部分 |
| --- | --- |
| `POSTGRES_PASSWORD` | `change-me` |
| `DATABASE_URL` | `user:` と `@localhost` の間にある「パスワード」 |

英数字だけのパスワードなら、URL 用に変換せずにそのまま使えます。
`.env` は Git の管理対象外です。

### 2. データベースと API を起動する

リポジトリ直下から順に実行します。
初回は Alembic がテーブルを作成し、次回以降は未適用の変更を反映します。

```bash
docker compose up -d --wait db
cd backend
uv sync --locked
uv run --env-file ../.env alembic upgrade head
uv run --env-file ../.env fastapi dev src/shogi_kif_search/api.py
```

ブラウザで [API ドキュメント](http://127.0.0.1:8000/docs)を開ければ、API は起動しています。
このターミナルは開いたままにしてください。

### 3. フロントエンドを起動する

別のターミナルを開き、リポジトリ直下から実行します。

```bash
cd frontend
npm ci
npm run dev
```

ブラウザで [http://localhost:5173/](http://localhost:5173/) を開くと、棋譜の登録画面と対局一覧が表示されます。

### 終了する

両方のターミナルで `Ctrl+C` を押してから、リポジトリ直下で次のコマンドを実行します。
登録した棋譜はデータベースのボリュームに残ります。

```bash
docker compose stop db
```

## 同一局面の検索を試す

同梱の 76 手の棋譜と、下の 7 手の棋譜を使って、6 手目の局面から次の一手を比べます。

> [!NOTE]
> サンプルも通常の対局と同じように保存されます。
> 現在、登録した対局の編集や削除はできません。
> 同じ棋譜を再登録すると、別の対局として集計されます。

### 棋譜を登録する

「ファイルをアップロード」で [backend/tests/data/game_001.kif](backend/tests/data/game_001.kif) を選び、自分を「先手」にして「登録」を押します。
続いて「テキストを貼り付け」に切り替え、下の棋譜も「先手」で登録します。

```text
1 ７六歩(77)
2 ３四歩(33)
3 ２六歩(27)
4 ８四歩(83)
5 ７七角(88)
6 ８五歩(84)
7 ２五歩(26)
```

一覧には登録日時の新しい順に対局が並びます。
「結果」欄には、登録時に選んだ先後から見た勝敗が表示されます。
貼り付けた棋譜には終局の行がないため、結果は「不明」です。

### 6 手目の局面を検索する

1. 一覧から 7 手の対局を開き、「次へ」で 6 手目まで進めます。
2. 盤面の下にある「この局面を検索」を押します。
3. 検索結果から「表示中」の印が付いていない方の対局を開きます。

### 次の一手を比べる

1. 同梱の棋譜で「次へ」を押すと、7 手目の **▲６八銀** が盤面に反映されます。
2. ブラウザの「戻る」で、貼り付けた棋譜の 6 手目に戻ります。
3. 「次へ」を押して、7 手目の **▲２五歩** を確認します。

同じ対局を 1 手ずつ戻したり進めたりするときは、盤面の「前へ」「次へ」を使います。
後で同じ局面から再生したいときは、「この局面の URL をコピー」を押してリンクを保存してください。

## 対応する棋譜

| 項目 | 対応範囲 |
| --- | --- |
| 棋譜 | 平手の KIF 形式の本譜のみ（変化手順は対象外） |
| ファイルの拡張子 | `.kif`、`.kifu`、`.txt` |
| 文字コード | UTF-8、Shift_JIS |
| API のリクエスト本文 | 最大 1 MB（1,000,000 バイト） |

ブラウザで対局者名、日時、コメントなどを取り除き、手合割、指し手、終局の行だけを API に送ります。
指し手の行に自由文が混じっている場合は、送信前にエラーを表示します。

勝敗は投了や千日手などの終局情報から判定します。
指し手がすべて将棋のルールに従っているかどうかは検証しません。

## 開発者向け情報

| 領域 | 主な技術と資料 |
| --- | --- |
| [フロントエンド](frontend/README.md) | React、TypeScript、Mantine、Vite、Vitest |
| [バックエンド](backend/README.md) | Python、FastAPI、SQLAlchemy、Alembic、pytest、Hypothesis |
| データベース | PostgreSQL 18、[ER 図](design/er.md) |
| API | [設計メモ](design/api.md)（認証など未実装の項目を含みます） |

### 局面の保存と検索

バックエンドでは、登録時に棋譜を 1 手ずつ再生し、各手の直後の局面を **SFEN**（局面を文字列で表す形式）で保存します。
検索には、盤上の駒の配置、持ち駒、手番から計算した 64 ビットの **Zobrist ハッシュ**を使います。
ハッシュの計算に手数を含めないため、異なる手数で現れた同じ局面も検索できます。

### コマンドラインで局面を確認する

`backend/` で次のコマンドを実行すると、データベースを起動せずに棋譜を読み込めます。

```bash
uv run --locked shogi-kif-search tests/data/game_001.kif
```

初期局面から最終手まで、各局面の手数、SFEN、ハッシュをタブ区切りで出力します。

## ライセンス

Copyright (C) 2026 Said-Ay

将棋ライブラリ [cshogi](https://github.com/TadaoYamaoka/cshogi) が GPL-3.0 で公開されているため、このプロジェクトでもソースコードのライセンスに [GNU GPL-3.0-only](LICENSE) を採用しています。

盤と駒の画像には [sunfish-shogi/shogi-images](frontend/public/shogi-images/README.md)（CC0）を使用しています。
