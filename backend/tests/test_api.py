# Copyright (C) 2026 Said-Ay
# SPDX-License-Identifier: GPL-3.0-only

"""api.pyのテスト。

PostgreSQLに対して動かす。環境変数 DATABASE_URL がなければ飛ばす。
各テストは1つのトランザクションの中で動き、終わったら取り消すので、DBにデータは残らない。
"""

import os
import uuid
from http import HTTPStatus
from typing import TYPE_CHECKING

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from shogi_kif_search.api import app, get_db, get_engine
from shogi_kif_search.db import Game, Move, Position

if TYPE_CHECKING:
    from collections.abc import Iterator
    from pathlib import Path

    from shogi_kif_search.db import Base

# game_001.kif の手数
GAME_001_MOVES = 76

# game_001.kif の1手目と最後の手。USIとSFENはcshogiで求めた値、ハッシュは zobrist-v1 の値
GAME_001_FIRST = {
    "move_number": 1,
    "move": "2g2f",
    "time_seconds": None,
    "position_hash": "29219ce88aaeb5ba",
    "sfen": "lnsgkgsnl/1r5b1/ppppppppp/9/9/7P1/PPPPPPP1P/1B5R1/LNSGKGSNL w -",
}
GAME_001_LAST = {
    "move_number": 76,
    "move": "5d6e",
    "time_seconds": None,
    "position_hash": "9127bfa4bb5cb2cb",
    "sfen": "1n1gkg1nl/3s3s1/p2ppp1pp/6p2/3s1P3/2+rSK1PP1/P2PP1b+nP/1P3g2L/+b8 b GN2LPr2p",
}


@pytest.fixture
def session() -> Iterator[Session]:
    """テストが終わったら取り消すトランザクションの中のセッション。"""
    if not os.environ.get("DATABASE_URL"):
        pytest.skip("環境変数 DATABASE_URL がないので、APIのテストを飛ばす。")
    with get_engine().connect() as connection:
        transaction = connection.begin()
        # API の中の commit は、外側のトランザクションを確定させず、セーブポイントを確定させるだけにする
        session = Session(bind=connection, join_transaction_mode="create_savepoint")
        try:
            yield session
        finally:
            session.close()
            transaction.rollback()


@pytest.fixture
def client(session: Session) -> Iterator[TestClient]:
    """APIが使うセッションを、テスト用のセッションに差し替えたクライアント。"""
    app.dependency_overrides[get_db] = lambda: session
    try:
        yield TestClient(app)
    finally:
        app.dependency_overrides.clear()


def _count(session: Session, table: type[Base]) -> int:
    """表の行数を数える。"""
    return session.scalar(select(func.count()).select_from(table)) or 0


def test_create_and_get_game(client: TestClient, game_001_path: Path) -> None:
    """棋譜を送ると201と対局のIDが返り、そのIDで全手を手数の順に取り出せることを確認する。"""
    kif = game_001_path.read_text(encoding="utf-8")
    response = client.post("/api/games", json={"kif": kif, "my_side": "black"})
    assert response.status_code == HTTPStatus.CREATED

    game_id = response.json()["game_id"]
    response = client.get(f"/api/games/{game_id}/moves")
    assert response.status_code == HTTPStatus.OK
    moves = response.json()["moves"]
    assert [move["move_number"] for move in moves] == list(range(1, GAME_001_MOVES + 1))
    assert moves[0] == GAME_001_FIRST
    assert moves[-1] == GAME_001_LAST


def test_create_game_same_positions(client: TestClient, session: Session, game_001_path: Path) -> None:
    """同じ棋譜を2回送ると2回とも登録でき、局面の行は増えないことを確認する。"""
    kif = game_001_path.read_text(encoding="utf-8")
    response = client.post("/api/games", json={"kif": kif, "my_side": "black"})
    assert response.status_code == HTTPStatus.CREATED
    first_count = _count(session, Position)

    response = client.post("/api/games", json={"kif": kif, "my_side": "white"})
    assert response.status_code == HTTPStatus.CREATED
    assert _count(session, Position) == first_count


@pytest.mark.parametrize(
    "kif",
    [
        pytest.param("aaaaa", id="unreadable_line"),
        # 2手目を1手目で空いた７七から動かす。KIFとしては読めるが、局面を進めるときに分かる
        pytest.param("1 ７六歩(77)\n2 ７六歩(77)\n", id="impossible_move"),
        # 5七の歩で後手の玉を取る。500ではなく400になる(#97)
        pytest.param("1 ５一歩(57)\n", id="king_capture"),
    ],
)
def test_create_game_invalid_kif(client: TestClient, session: Session, kif: str) -> None:
    """KIFとして受け付けられない棋譜は400になり、対局も指し手も残らないことを確認する。"""
    games_before = _count(session, Game)
    moves_before = _count(session, Move)
    response = client.post("/api/games", json={"kif": kif, "my_side": "black"})
    assert response.status_code == HTTPStatus.BAD_REQUEST
    assert _count(session, Game) == games_before
    assert _count(session, Move) == moves_before


def test_get_game_moves_not_found(client: TestClient) -> None:
    """ない対局のIDを指定すると404になることを確認する。"""
    response = client.get(f"/api/games/{uuid.uuid4()}/moves")
    assert response.status_code == HTTPStatus.NOT_FOUND
