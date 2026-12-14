# Copyright (C) 2026 Said-Ay
# SPDX-License-Identifier: GPL-3.0-only

"""APIの処理を行う。"""

import os
import uuid
from datetime import datetime
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from collections.abc import Iterator
from functools import cache
from typing import Annotated, Literal

from fastapi import Depends, FastAPI, HTTPException, Path, Query
from pydantic import BaseModel
from sqlalchemy import Engine, create_engine
from sqlalchemy.orm import Session

from shogi_kif_search.body_limit import BodySizeLimitMiddleware
from shogi_kif_search.db import Game, User, get_or_create_user
from shogi_kif_search.game import iter_played_moves
from shogi_kif_search.kif import KifGame, parse_kif
from shogi_kif_search.repository import (
    add_moves,
    add_positions,
    count_games,
    count_occurrences,
    get_game_with_move_count,
    list_games,
    list_moves_with_sfen,
    search_position,
    summarize_position,
)
from shogi_kif_search.result import judge_result

# リクエストの本文の上限。decisions #75 のとおり。KIF は1局で数十 KB ほどなので、1 MB あれば足りる
MAX_BODY_BYTES = 1_000_000

app = FastAPI()
app.add_middleware(BodySizeLimitMiddleware, max_bytes=MAX_BODY_BYTES)

# 棋譜の一覧を区切るときの、1回に返す数の既定値と上限
DEFAULT_LIMIT = 20
MAX_LIMIT = 100

# 局面ハッシュの書き方。16桁の小文字の16進数だけを受け付け、同じ検索の URL を1つに決める
POSITION_HASH_PATTERN = r"^[0-9a-f]{16}$"


class GameCreateRequestSchema(BaseModel):
    """棋譜のアップロードのリクエストの本文。

    Attributes:
        kif: KIF形式の棋譜。
        my_side: 自分が先手なら `black`、後手なら `white`。
    """

    kif: str
    my_side: Literal["black", "white"]


class GameCreateResponseSchema(BaseModel):
    """棋譜のアップロードのレスポンス。

    Attributes:
        game_id: 登録した対局のID。
    """

    game_id: uuid.UUID


class MoveResponseSchema(BaseModel):
    """盤面の再生のレスポンスの1手分。

    Attributes:
        move_number: 何手目か。1から。
        move: USI形式の指し手。
        time_seconds: その手の消費時間。単位は秒。分からないときはNone。
        position_hash: その手を指した後の局面のハッシュ。16桁の16進数。
        sfen: その手を指した後の局面のSFEN。手数を除く。
    """

    move_number: int
    move: str
    time_seconds: int | None
    position_hash: str
    sfen: str


class GameMovesResponseSchema(BaseModel):
    """盤面の再生のレスポンス。

    Attributes:
        game_id: 対局のID。
        moves: 初手から順に並べた全手。
    """

    game_id: uuid.UUID
    moves: list[MoveResponseSchema]


class GameSummarySchema(BaseModel):
    """棋譜の一覧の1局分。1局の情報のレスポンスも同じ形にする。

    Attributes:
        game_id: 対局のID。
        created_at: 棋譜を登録した日時。
        my_side: 自分が先手なら `black`、後手なら `white`。
        result: 盤上の結果。`black_win`・`white_win`・`draw`・`unknown` のどれか。
        move_count: 手数。
    """

    game_id: uuid.UUID
    created_at: datetime
    my_side: str
    result: str
    move_count: int


class GameListResponseSchema(BaseModel):
    """棋譜の一覧のレスポンス。

    Attributes:
        total: 区切る前の対局の数。
        games: 新しい順に並べ、区切った対局。
    """

    total: int
    games: list[GameSummarySchema]


class PositionSummarySchema(BaseModel):
    """同一局面の検索の対局件数と勝敗。

    1局に同じ局面が2回現れても1局と数える。

    Attributes:
        games: その局面が現れた対局の数。
        black_win: そのうち先手が勝った対局の数。
        white_win: そのうち後手が勝った対局の数。
        draw: そのうち引き分けの対局の数。
        unknown: そのうち結果の分からない対局の数。
    """

    games: int
    black_win: int
    white_win: int
    draw: int
    unknown: int


class OccurrenceSchema(BaseModel):
    """同一局面の検索の、その局面が現れた手の1件分。

    Attributes:
        game_id: 対局のID。
        move_number: その局面になった手数。
        created_at: 対局の棋譜を登録した日時。
        my_side: 自分が先手なら `black`、後手なら `white`。
        result: 盤上の結果。
    """

    game_id: uuid.UUID
    move_number: int
    created_at: datetime
    my_side: str
    result: str


class PositionSearchResponseSchema(BaseModel):
    """同一局面の検索のレスポンス。

    Attributes:
        position_hash: 探した局面のハッシュ。
        total: 区切る前の、その局面が現れた手の数。
        summary: 対局の単位で数えた件数と勝敗。
        occurrences: その局面が現れた手。区切ったもの。
    """

    position_hash: str
    total: int
    summary: PositionSummarySchema
    occurrences: list[OccurrenceSchema]


def _game_summary(game: Game, move_count: int) -> GameSummarySchema:
    """対局と手数から、一覧の1局分を作る。"""
    return GameSummarySchema(
        game_id=game.game_id,
        created_at=game.created_at,
        my_side=game.my_side,
        result=game.result,
        move_count=move_count,
    )


@cache
def get_engine() -> Engine:
    """DBのエンジンを返す。"""
    return create_engine(os.environ["DATABASE_URL"])


def get_db() -> Iterator[Session]:
    """DBのセッションを返す。"""
    with Session(get_engine()) as session:
        yield session  # ①準備 → ②値を渡す → ③後片付け、の3段構成


@app.post("/api/games", status_code=201)
def create_game(
    request: GameCreateRequestSchema, session: Annotated[Session, Depends(get_db)]
) -> GameCreateResponseSchema:
    """棋譜をアップロードする。"""
    try:
        kif_game: KifGame = parse_kif(request.kif)
        # ジェネレータは取り出すときに局面を進めるので、DBに書く前に全手を検証するためにリストにする
        played_moves = list(iter_played_moves(kif_game))
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e)) from e
    user: User = get_or_create_user(session, "local")
    game: Game = Game(
        user_id=user.user_id, my_side=request.my_side, game_id=uuid.uuid4(), result=judge_result(kif_game)
    )
    session.add(game)
    add_positions(session, played_moves)
    add_moves(session, game.game_id, played_moves)
    session.commit()  # 対局・局面・指し手をまとめて1回で確定する
    return GameCreateResponseSchema(game_id=game.game_id)


@app.get("/api/games", response_model=GameListResponseSchema)
def get_games(
    session: Annotated[Session, Depends(get_db)],
    limit: Annotated[int, Query(ge=1, le=MAX_LIMIT)] = DEFAULT_LIMIT,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> GameListResponseSchema:
    """棋譜の一覧を、新しい順に区切って返す。"""
    rows = list_games(session, limit=limit, offset=offset)
    return GameListResponseSchema(
        total=count_games(session),
        games=[_game_summary(game, move_count) for game, move_count in rows],
    )


@app.get("/api/games/{game_id}", response_model=GameSummarySchema)
def get_game(game_id: uuid.UUID, session: Annotated[Session, Depends(get_db)]) -> GameSummarySchema:
    """1局の情報を返す。"""
    row = get_game_with_move_count(session, game_id)
    if row is None:
        raise HTTPException(status_code=404, detail="Game not found")
    game, move_count = row
    return _game_summary(game, move_count)


@app.get("/api/games/{game_id}/moves", response_model=GameMovesResponseSchema)
def get_game_moves(
    game_id: uuid.UUID, session: Annotated[Session, Depends(get_db)]
) -> GameMovesResponseSchema:
    """対局の全手を返す。"""
    game: Game | None = session.get(Game, game_id)
    if game is None:
        raise HTTPException(status_code=404, detail="Game not found")
    rows = list_moves_with_sfen(session, game_id)
    return GameMovesResponseSchema(
        game_id=game.game_id,
        moves=[
            MoveResponseSchema(
                move_number=move.move_number,
                move=move.move,
                time_seconds=move.time_seconds,
                position_hash=f"{move.position_hash:016x}",
                sfen=sfen,
            )
            for move, sfen in rows
        ],
    )


@app.get("/api/positions/{position_hash}/games", response_model=PositionSearchResponseSchema)
def get_position_games(
    position_hash: Annotated[str, Path(pattern=POSITION_HASH_PATTERN)],
    session: Annotated[Session, Depends(get_db)],
    limit: Annotated[int, Query(ge=1, le=MAX_LIMIT)] = DEFAULT_LIMIT,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> PositionSearchResponseSchema:
    """その局面が現れた対局の手を探す。

    該当がなくても404にせず空の一覧を返す。局面の表は全ユーザーで共有しているので
    応答を変えると誰かがその局面を通ったことが分かってしまうため。
    """
    hash_value = int(position_hash, 16)
    counts = summarize_position(session, hash_value)
    rows = search_position(session, hash_value, limit=limit, offset=offset)
    return PositionSearchResponseSchema(
        position_hash=position_hash,
        total=count_occurrences(session, hash_value),
        summary=PositionSummarySchema(
            games=sum(counts.values()),
            black_win=counts.get("black_win", 0),
            white_win=counts.get("white_win", 0),
            draw=counts.get("draw", 0),
            unknown=counts.get("unknown", 0),
        ),
        occurrences=[
            OccurrenceSchema(
                game_id=game.game_id,
                move_number=move_number,
                created_at=game.created_at,
                my_side=game.my_side,
                result=game.result,
            )
            for game, move_number in rows
        ],
    )
