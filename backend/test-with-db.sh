#!/usr/bin/env bash
# Copyright (C) 2026 Said-Ay
# SPDX-License-Identifier: GPL-3.0-only

# 開発用の .env や永続ボリュームを使わず、実行ごとに空のDBを用意する。
set -euo pipefail
cd "$(dirname "$0")"
unset DATABASE_URL
container=$(docker run --rm -d -p 127.0.0.1::5432 \
  -e POSTGRES_USER=user -e POSTGRES_PASSWORD=test-password \
  -e POSTGRES_DB=shogi_kif_test postgres:18)
trap 'docker stop "$container" >/dev/null' EXIT

# 初期化中の一時サーバはソケットだけで待ち受けるため、TCPで確認する。
for attempt in {1..30}; do
  if docker exec "$container" pg_isready -q -h 127.0.0.1 -U user -d shogi_kif_test; then
    break
  fi
  if [[ $attempt == 30 ]]; then
    echo "テスト用PostgreSQLの起動がタイムアウトしました。" >&2
    exit 1
  fi
  sleep 1
done

address=$(docker port "$container" 5432/tcp)
export TEST_DATABASE_URL="postgresql+psycopg://user:test-password@$address/shogi_kif_test"
DATABASE_URL="$TEST_DATABASE_URL" uv run --locked alembic upgrade head
uv run --locked pytest "$@"
