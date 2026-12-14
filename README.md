# shogi-kif-search
同一局面検索ができる将棋棋譜Webアプリ

## 開発
バックエンド開発環境のつくり方は[backend/README.md](backend/README.md)を参照

### 手元で動かす

リポジトリ直下に `.env` を置く（`.env.example` をコピーして、`POSTGRES_PASSWORD` と `DATABASE_URL` を書く）。そのうえで、DB・API・フロントの順に起動する。API とフロントは、それぞれ別のターミナルで動かしたままにする。

| 何を | どこで | コマンド |
| --- | --- | --- |
| DB（PostgreSQL） | リポジトリ直下 | `docker compose up -d db` |
| テーブルの作成・更新（初回と、マイグレーションを足したとき） | `backend/` | `uv run --env-file ../.env alembic upgrade head` |
| API（`127.0.0.1:8000`） | `backend/` | `uv run --env-file ../.env fastapi dev src/shogi_kif_search/api.py` |
| フロント（`localhost:5173`） | `frontend/` | `npm run dev` |

ブラウザで `http://localhost:5173/` を開く。止めるときは、API とフロントは `Ctrl + C`、DB は `docker compose stop db`。

## ライセンス

Copyright (C) 2026 Said-Ay

このプログラムはフリーソフトウェアです。GNU General Public License バージョン3（GPL-3.0-only）の条件のもとで、再頒布や改変ができます。全文は [LICENSE](LICENSE) を参照してください。

依存ライブラリの [cshogi](https://github.com/TadaoYamaoka/cshogi) が GPL-3.0 のため、このリポジトリも GPL-3.0 で公開しています。
