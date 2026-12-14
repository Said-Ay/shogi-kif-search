# Copyright (C) 2026 Said-Ay
# SPDX-License-Identifier: GPL-3.0-only

"""棋譜の登録・再生・検索で使うAPIのリクエストとレスポンス。"""

import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel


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
