# Copyright (C) 2026 Said-Ay
# SPDX-License-Identifier: GPL-3.0-only

"""対局の指し手と局面を、DBに保存したり取り出したりする。

コミットはしない。呼び出し側が、対局の単位で1回だけコミットする。
"""

from typing import TYPE_CHECKING

from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert

from shogi_kif_search.db import Move, Position
from shogi_kif_search.sfen import strip_move_number
from shogi_kif_search.usi import to_usi

if TYPE_CHECKING:
    import uuid
    from collections.abc import Sequence

    from sqlalchemy.orm import Session

    from shogi_kif_search.game import PlayedMove


def add_positions(session: Session, played_moves: Sequence[PlayedMove]) -> None:
    """指し手の直後の局面を、局面の表に足す。すでにある局面は足さない。

    同じ局面は、ほかの対局や同じ対局の中で何度出てきても1行にする。

    Args:
        session: DBのセッション。
        played_moves: 指し手と直後の局面の組。
    """
    if not played_moves:
        return
    # 同じ対局の中で同じ局面が出てきたときも1行にするため、ハッシュで重複を除いてから送る
    sfens = {p.after.hash_value: strip_move_number(p.after.sfen) for p in played_moves}
    statement = (
        insert(Position)
        .values([{"position_hash": h, "sfen": sfen} for h, sfen in sfens.items()])
        .on_conflict_do_nothing(index_elements=[Position.position_hash])
    )
    session.execute(statement)


def add_moves(session: Session, game_id: uuid.UUID, played_moves: Sequence[PlayedMove]) -> None:
    """対局の指し手を、指し手の表に足す。

    指し手が指す局面は、先に `add_positions` で足しておく。

    Args:
        session: DBのセッション。
        game_id: 対局のID。
        played_moves: 指し手と直後の局面の組。
    """
    session.add_all(
        Move(
            game_id=game_id,
            move_number=p.after.move_number,
            move=to_usi(p.move),
            time_seconds=None,
            position_hash=p.after.hash_value,
        )
        for p in played_moves
    )


def list_moves_with_sfen(session: Session, game_id: uuid.UUID) -> list[tuple[Move, str]]:
    """対局の指し手を、直後の局面のSFENと組にして、手数の順に取り出す。

    Args:
        session: DBのセッション。
        game_id: 対局のID。

    Returns:
        1手目から順に並べた、指し手と直後の局面のSFENの組。SFENは手数を除いたもの。
    """
    statement = (
        select(Move, Position.sfen)
        .join(Position, Move.position_hash == Position.position_hash)
        .where(Move.game_id == game_id)
        .order_by(Move.move_number)
    )
    return [(move, sfen) for move, sfen in session.execute(statement).all()]
