# Copyright (C) 2026 Said-Ay
# SPDX-License-Identifier: GPL-3.0-only

"""api.pyのテスト。

PostgreSQLに対して動かす。環境変数 DATABASE_URL がなければ飛ばす。
各テストは1つのトランザクションの中で動き、終わったら取り消すので、DBにデータは残らない。
"""

import os
import uuid
from datetime import UTC, datetime, timedelta
from http import HTTPStatus
from typing import TYPE_CHECKING

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from shogi_kif_search.api import MAX_BODY_BYTES, app, get_db, get_engine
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


def _post_games(client: TestClient, session: Session, kifs: list[str]) -> list[str]:
    """棋譜を順に登録し、登録した順に1分ずつ新しい日時にして、対局のIDを返す。

    テストは1つのトランザクションの中で動くので、`now()` で決まる登録日時はすべて同じになる。
    並び順を確かめられるように、日時を直接書き換える。
    """
    base = datetime(2026, 1, 1, tzinfo=UTC)
    game_ids = []
    for i, kif in enumerate(kifs):
        response = client.post("/api/games", json={"kif": kif, "my_side": "black"})
        assert response.status_code == HTTPStatus.CREATED
        game_id = response.json()["game_id"]
        session.execute(
            update(Game)
            .where(Game.game_id == uuid.UUID(game_id))
            .values(created_at=base + timedelta(minutes=i))
        )
        game_ids.append(game_id)
    return game_ids


def test_get_games(client: TestClient, session: Session, game_001_path: Path) -> None:
    """棋譜の一覧が新しい順に並び、手数と区切る前の数が返ることを確認する。"""
    games_before = _count(session, Game)
    kifs = [game_001_path.read_text(encoding="utf-8"), "1 ７六歩(77)\n", "1 ２六歩(27)\n2 ８四歩(83)\n"]
    game_ids = _post_games(client, session, kifs)

    response = client.get("/api/games", params={"limit": 3})
    assert response.status_code == HTTPStatus.OK
    data = response.json()
    assert data["total"] == games_before + len(kifs)
    # 最後に登録したものが先頭に来る
    assert [game["game_id"] for game in data["games"]] == list(reversed(game_ids))
    assert [game["move_count"] for game in data["games"]] == [2, 1, GAME_001_MOVES]
    assert data["games"][0]["my_side"] == "black"
    # 終局の行がない棋譜は unknown、game_001.kif は77手目(先手の番)の投了なので後手の勝ち
    assert [game["result"] for game in data["games"]] == ["unknown", "unknown", "white_win"]


def test_get_games_limit_offset(client: TestClient, session: Session) -> None:
    """`limit` と `offset` で区切れて、`total` は区切る前の数のままであることを確認する。"""
    games_before = _count(session, Game)
    game_ids = _post_games(client, session, ["1 ７六歩(77)\n"] * 3)

    response = client.get("/api/games", params={"limit": 1, "offset": 1})
    assert response.status_code == HTTPStatus.OK
    data = response.json()
    assert data["total"] == games_before + len(game_ids)
    assert [game["game_id"] for game in data["games"]] == [game_ids[1]]


@pytest.mark.parametrize(
    "params",
    [
        pytest.param({"limit": 0}, id="limit_zero"),
        pytest.param({"limit": 101}, id="limit_too_large"),
        pytest.param({"offset": -1}, id="offset_negative"),
    ],
)
def test_get_games_invalid_params(client: TestClient, params: dict[str, int]) -> None:
    """`limit` が1〜100の外か、`offset` が負なら422になることを確認する。"""
    response = client.get("/api/games", params=params)
    assert response.status_code == HTTPStatus.UNPROCESSABLE_ENTITY


def test_get_game(client: TestClient, session: Session, game_001_path: Path) -> None:
    """1局の情報が、一覧の1件と同じ形で返ることを確認する。"""
    [game_id] = _post_games(client, session, [game_001_path.read_text(encoding="utf-8")])

    response = client.get(f"/api/games/{game_id}")
    assert response.status_code == HTTPStatus.OK
    game = response.json()
    assert game["game_id"] == game_id
    assert game["move_count"] == GAME_001_MOVES
    assert game["result"] == "white_win"
    listed = client.get("/api/games", params={"limit": 1}).json()["games"][0]
    assert game == listed


def test_get_game_not_found(client: TestClient) -> None:
    """ない対局のIDを指定すると404になることを確認する。"""
    response = client.get(f"/api/games/{uuid.uuid4()}")
    assert response.status_code == HTTPStatus.NOT_FOUND


# 玉を行って戻す手順。2手目の後と6手目の後が同じ局面(盤上・持ち駒・手番がすべて同じ)になる
REPEATING_KIF = "1 ５八玉(59)\n2 ５二玉(51)\n3 ５九玉(58)\n4 ５一玉(52)\n5 ５八玉(59)\n6 ５二玉(51)\n"


def _position_hash(client: TestClient, game_id: str, move_number: int) -> str:
    """登録した対局のその手を指した後の局面のハッシュを取り出す。"""
    moves = client.get(f"/api/games/{game_id}/moves").json()["moves"]
    position_hash: str = moves[move_number - 1]["position_hash"]
    return position_hash


def test_search_position(client: TestClient, session: Session, game_001_path: Path) -> None:
    """同じ局面を通る2局を登録するとどちらも検索の結果に出ることを確認する。"""
    kif = game_001_path.read_text(encoding="utf-8")
    [first_id] = _post_games(client, session, [kif])
    position_hash = _position_hash(client, first_id, GAME_001_MOVES)
    # 手元のDBにすでに同じ棋譜があっても確かめられるように、登録の前後の差で数える
    before = client.get(f"/api/positions/{position_hash}/games").json()

    [second_id] = _post_games(client, session, [kif])
    response = client.get(f"/api/positions/{position_hash}/games", params={"limit": 100})
    assert response.status_code == HTTPStatus.OK
    data = response.json()
    assert data["position_hash"] == position_hash
    assert data["total"] == before["total"] + 1
    assert data["summary"]["games"] == before["summary"]["games"] + 1
    # game_001.kif は77手目(先手の番)の投了なので、後手の勝ちとして数える
    assert data["summary"]["white_win"] == before["summary"]["white_win"] + 1
    found = {(o["game_id"], o["move_number"]) for o in data["occurrences"]}
    assert {(first_id, GAME_001_MOVES), (second_id, GAME_001_MOVES)} <= found


def test_search_position_twice_in_one_game(client: TestClient, session: Session) -> None:
    """1局に同じ局面が2回現れると手は2件、対局は1局と数えることを確認する。"""
    [game_id] = _post_games(client, session, [REPEATING_KIF])
    position_hash = _position_hash(client, game_id, 2)
    assert _position_hash(client, game_id, 6) == position_hash

    data = client.get(f"/api/positions/{position_hash}/games").json()
    assert data["total"] == 2  # noqa: PLR2004
    assert data["summary"]["games"] == 1
    assert [(o["game_id"], o["move_number"]) for o in data["occurrences"]] == [(game_id, 2), (game_id, 6)]


def test_search_position_not_found(client: TestClient) -> None:
    """どの対局にも現れない局面は404ではなく200と空の一覧になることを確認する。"""
    response = client.get("/api/positions/0000000000000001/games")
    assert response.status_code == HTTPStatus.OK
    data = response.json()
    assert data["total"] == 0
    assert data["summary"] == {"games": 0, "black_win": 0, "white_win": 0, "draw": 0, "unknown": 0}
    assert data["occurrences"] == []


@pytest.mark.parametrize(
    "position_hash",
    [
        pytest.param("29219CE88AAEB5BA", id="upper_case"),
        pytest.param("29219ce88aaeb5b", id="too_short"),
        pytest.param("29219ce88aaeb5bag", id="too_long"),
        pytest.param("zz219ce88aaeb5ba", id="not_hex"),
    ],
)
def test_search_position_invalid_hash(client: TestClient, position_hash: str) -> None:
    """ハッシュが16桁の小文字の16進数でなければ422になることを確認する。"""
    response = client.get(f"/api/positions/{position_hash}/games")
    assert response.status_code == HTTPStatus.UNPROCESSABLE_ENTITY


def test_create_game_too_large(client: TestClient, session: Session) -> None:
    """1 MB を超える本文は 413 で断り、対局も指し手も残さない。"""
    before = (_count(session, Game), _count(session, Move))

    response = client.post("/api/games", json={"kif": "x" * (MAX_BODY_BYTES + 1), "my_side": "black"})

    assert response.status_code == HTTPStatus.REQUEST_ENTITY_TOO_LARGE
    assert (_count(session, Game), _count(session, Move)) == before


def test_create_game_too_large_chunked(client: TestClient, session: Session) -> None:
    """Content-Length のない chunked の本文も、上限を超えたところで 413 で断り、対局も指し手も残さない。"""
    before = (_count(session, Game), _count(session, Move))
    chunk = b"x" * 100_000

    def body() -> Iterator[bytes]:
        for _ in range(MAX_BODY_BYTES // len(chunk) + 1):
            yield chunk

    response = client.post("/api/games", content=body(), headers={"Content-Type": "application/json"})

    assert response.status_code == HTTPStatus.REQUEST_ENTITY_TOO_LARGE
    assert (_count(session, Game), _count(session, Move)) == before
