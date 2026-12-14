# shogi-kif-search（backend）

## 開発環境のつくり方
1. uvの導入

```bash
# macOS/Linux
curl -LsSf https://astral.sh/uv/install.sh | sh
```

```powershell
# Windows
powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"
```

2. セットアップ

```bash
git clone https://github.com/Said-Ay/shogi-kif-search.git # リポジトリのクローン
cd shogi-kif-search/backend
uv sync --locked                 # 依存のインストール
uv run pre-commit install        # Git にpre-commitのフックを登録
```

3. テストコマンド（`backend/` で実行）

```bash
uv run pytest --cov                       # テスト用DBの設定がなければAPIテストをスキップ
bash test-with-db.sh --cov                # Dockerで使い捨てのPostgreSQL 18を起動して全体をテスト
bash test-with-db.sh tests/test_api.py    # APIだけをテスト
```

`test-with-db.sh` は空のDBにマイグレーションを適用し、テスト終了時にコンテナを破棄する。開発用のDBや `.env` は不要。オプションやテスト名はそのまま pytest に渡せる。

CIなどで別途DBを用意する場合は、名前が `_test` で終わる空の専用DBを作り、接続先を `TEST_DATABASE_URL` に設定する。`DATABASE_URL="$TEST_DATABASE_URL" uv run --locked alembic upgrade head` でテーブルを作ってからテストする。APIテストは開発用の `DATABASE_URL` を接続先に使わない。外部エンジンのテストには別途 `ENGINE_PATH` が必要。

## kifファイルの扱いについて
テストデータのkifを`tests/data/`以下に置く。エンジン同士の対局をメインとし、リアルの対局では加えて相手の了承を、オンライン対局サービスではさらに利用規約などを確認すること。kifファイルには絶対に個人情報を残さない。
