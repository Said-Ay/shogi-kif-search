# Copyright (C) 2026 Said-Ay
# SPDX-License-Identifier: GPL-3.0-only

"""APIの処理を行う。"""

import os
import uuid
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from collections.abc import Iterator
from functools import cache
from typing import Annotated, Literal

from fastapi import Depends, FastAPI, HTTPException
from pydantic import BaseModel
from sqlalchemy import Engine, create_engine
from sqlalchemy.orm import Session

from shogi_kif_search.db import Game, User, get_or_create_user
from shogi_kif_search.game import iter_played_moves
from shogi_kif_search.kif import KifGame, parse_kif
from shogi_kif_search.repository import add_moves, add_positions, list_moves_with_sfen

app = FastAPI()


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
    game: Game = Game(user_id=user.user_id, my_side=request.my_side, game_id=uuid.uuid4(), result="unknown")
    session.add(game)
    add_positions(session, played_moves)
    add_moves(session, game.game_id, played_moves)
    session.commit()  # 対局・局面・指し手をまとめて1回で確定する
    return GameCreateResponseSchema(game_id=game.game_id)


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
