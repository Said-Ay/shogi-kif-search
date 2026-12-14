# Copyright (C) 2026 Said-Ay
# SPDX-License-Identifier: GPL-3.0-only

"""APIの処理を行う。"""

import os
import uuid  # noqa: TC003 FastAPI が実行時にパス引数の型を読み取る
from functools import cache
from typing import TYPE_CHECKING, Annotated

from fastapi import Depends, FastAPI, HTTPException, Path, Query
from sqlalchemy import Engine, create_engine
from sqlalchemy.orm import Session

from shogi_kif_search.body_limit import BodySizeLimitMiddleware
from shogi_kif_search.game import iter_played_moves
from shogi_kif_search.kif import parse_kif
from shogi_kif_search.repository import (
    add_game,
    count_games,
    get_game_with_move_count,
    get_or_create_user,
    list_games,
    list_moves_with_sfen,
    search_position,
    summarize_position,
)
from shogi_kif_search.result import judge_result
from shogi_kif_search.schemas import (
    GameCreateRequestSchema,
    GameCreateResponseSchema,
    GameListResponseSchema,
    GameMovesResponseSchema,
    GameSummarySchema,
    MoveResponseSchema,
    OccurrenceSchema,
    PositionSearchResponseSchema,
    PositionSummarySchema,
)

if TYPE_CHECKING:
    from collections.abc import Iterator

    from shogi_kif_search.db import Game

# リクエストの本文の上限。decisions #75 のとおり。KIF は1局で数十 KB ほどなので、1 MB あれば足りる
MAX_BODY_BYTES = 1_000_000

app = FastAPI()
app.add_middleware(BodySizeLimitMiddleware, max_bytes=MAX_BODY_BYTES)

# 棋譜の一覧を区切るときの、1回に返す数の既定値と上限
DEFAULT_LIMIT = 20
MAX_LIMIT = 100

# 局面ハッシュの書き方。16桁の小文字の16進数だけを受け付け、同じ検索の URL を1つに決める
POSITION_HASH_PATTERN = r"^[0-9a-f]{16}$"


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
        yield session


DbSession = Annotated[Session, Depends(get_db)]
PageLimit = Annotated[int, Query(ge=1, le=MAX_LIMIT)]
PageOffset = Annotated[int, Query(ge=0)]


@app.post("/api/games", status_code=201)
def create_game(request: GameCreateRequestSchema, session: DbSession) -> GameCreateResponseSchema:
    """棋譜をアップロードする。"""
    try:
        kif_game = parse_kif(request.kif)
        # ジェネレータは取り出すときに局面を進めるので、DBに書く前に全手を検証するためにリストにする
        played_moves = list(iter_played_moves(kif_game))
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e)) from e
    user = get_or_create_user(session, "local")
    game_id = add_game(
        session,
        user_id=user.user_id,
        my_side=request.my_side,
        result=judge_result(kif_game),
        played_moves=played_moves,
    )
    session.commit()
    return GameCreateResponseSchema(game_id=game_id)


@app.get("/api/games", response_model=GameListResponseSchema)
def get_games(
    session: DbSession,
    limit: PageLimit = DEFAULT_LIMIT,
    offset: PageOffset = 0,
) -> GameListResponseSchema:
    """棋譜の一覧を、新しい順に区切って返す。"""
    rows = list_games(session, limit=limit, offset=offset)
    return GameListResponseSchema(
        total=count_games(session),
        games=[_game_summary(game, move_count) for game, move_count in rows],
    )


@app.get("/api/games/{game_id}", response_model=GameSummarySchema)
def get_game(game_id: uuid.UUID, session: DbSession) -> GameSummarySchema:
    """1局の情報を返す。"""
    row = get_game_with_move_count(session, game_id)
    if row is None:
        raise HTTPException(status_code=404, detail="Game not found")
    game, move_count = row
    return _game_summary(game, move_count)


@app.get("/api/games/{game_id}/moves", response_model=GameMovesResponseSchema)
def get_game_moves(game_id: uuid.UUID, session: DbSession) -> GameMovesResponseSchema:
    """対局の全手を返す。"""
    rows = list_moves_with_sfen(session, game_id)
    if rows is None:
        raise HTTPException(status_code=404, detail="Game not found")
    return GameMovesResponseSchema(
        game_id=game_id,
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
    session: DbSession,
    limit: PageLimit = DEFAULT_LIMIT,
    offset: PageOffset = 0,
) -> PositionSearchResponseSchema:
    """その局面が現れた対局の手を探す。

    該当がなくても404にせず空の一覧を返す。局面の表は全ユーザーで共有しているので
    応答を変えると誰かがその局面を通ったことが分かってしまうため。
    """
    hash_value = int(position_hash, 16)
    total, counts = summarize_position(session, hash_value)
    rows = search_position(session, hash_value, limit=limit, offset=offset)
    return PositionSearchResponseSchema(
        position_hash=position_hash,
        total=total,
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
