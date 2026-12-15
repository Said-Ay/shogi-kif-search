# Copyright (C) 2026 Said-Ay
# SPDX-License-Identifier: GPL-3.0-only

"""ユーザー、対局、指し手、局面をDBに保存したり取り出したりする。

コミットはしない。呼び出し側が、対局の単位で1回だけコミットする。
"""

import uuid
from typing import TYPE_CHECKING

from sqlalchemy import distinct, func, select
from sqlalchemy.dialects.postgresql import insert

from shogi_kif_search.db import Game, Move, Position, User
from shogi_kif_search.sfen import strip_move_number
from shogi_kif_search.usi import to_usi

if TYPE_CHECKING:
    from collections.abc import Sequence

    from sqlalchemy import Select
    from sqlalchemy.orm import Session

    from shogi_kif_search.game import PlayedMove
    from shogi_kif_search.result import GameResult


def get_or_create_user(session: Session, tailscale_login: str) -> User:
    """Tailscaleのアカウントに対応するユーザーを取り出す。まだいなければ作る。

    表示名は、最初はTailscaleのアカウントと同じにする。コミットは呼び出し側で行う。

    Args:
        session: DBのセッション。
        tailscale_login: Tailscaleのアカウント。

    Returns:
        ユーザー。
    """
    # 同時に2つのリクエストが来ても行が1つになるように、すでにあれば何もしないINSERTにする
    statement = (
        insert(User)
        .values(tailscale_login=tailscale_login, display_name=tailscale_login)
        .on_conflict_do_nothing(index_elements=[User.tailscale_login])
    )
    session.execute(statement)
    return session.execute(select(User).where(User.tailscale_login == tailscale_login)).scalar_one()


def add_game(
    session: Session, *, user_id: int, my_side: str, result: GameResult, played_moves: Sequence[PlayedMove]
) -> uuid.UUID:
    """検証済みの対局を保存し、対局IDを返す。

    Args:
        session: DBのセッション。
        user_id: 棋譜を登録するユーザーのID。
        my_side: 自分の先後。
        result: 盤上の勝敗。
        played_moves: 全手を検証した指し手と直後の局面の組。

    Returns:
        登録した対局のID。
    """
    game_id = uuid.uuid4()
    session.add(Game(game_id=game_id, user_id=user_id, my_side=my_side, result=result))
    # 指し手は局面を外部キーで参照するので、先に局面を登録する
    _add_positions(session, played_moves)
    _add_moves(session, game_id, played_moves)
    return game_id


def _add_positions(session: Session, played_moves: Sequence[PlayedMove]) -> None:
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


def _add_moves(session: Session, game_id: uuid.UUID, played_moves: Sequence[PlayedMove]) -> None:
    """対局の指し手を、指し手の表に足す。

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


def list_moves_with_sfen(session: Session, game_id: uuid.UUID) -> list[tuple[Move, str]] | None:
    """対局の指し手を、直後の局面のSFENと組にして、手数の順に取り出す。

    Args:
        session: DBのセッション。
        game_id: 対局のID。

    Returns:
        1手目から順に並べた、指し手と直後の局面のSFENの組。SFENは手数を除いたもの。
        対局が存在しなければ None、0手の対局なら空のリスト。
    """
    statement = (
        select(Move, Position.sfen)
        .join(Position, Move.position_hash == Position.position_hash)
        .where(Move.game_id == game_id)
        .order_by(Move.move_number)
    )
    rows = [(move, sfen) for move, sfen in session.execute(statement)]
    # 指し手がないときだけ、0手の対局と存在しない対局を区別する
    if not rows and session.get(Game, game_id) is None:
        return None
    return rows


def _select_games_with_move_count() -> Select[Game, int]:
    """対局と、その対局の手数を組にして取り出すクエリを作る。

    手数は指し手の表から数える。対局ごとに数え直さず、1回のクエリでまとめて数える。
    """
    return (
        select(Game, func.count(Move.move_number))
        .outerjoin(Move, Move.game_id == Game.game_id)
        .group_by(Game.game_id)
    )


def list_games(session: Session, limit: int, offset: int) -> list[tuple[Game, int]]:
    """対局を新しい順に区切って、手数と組にして取り出す。

    登録した日時の降順に並べ、同じなら対局のIDの順にする。

    Args:
        session: DBのセッション。
        limit: 取り出す対局の数の上限。
        offset: 先頭から飛ばす対局の数。

    Returns:
        対局と手数の組。
    """
    statement = (
        _select_games_with_move_count()
        .order_by(Game.created_at.desc(), Game.game_id)
        .limit(limit)
        .offset(offset)
    )
    return [(game, move_count) for game, move_count in session.execute(statement).all()]


def count_games(session: Session) -> int:
    """対局の数を数える。

    Args:
        session: DBのセッション。

    Returns:
        区切る前の対局の数。
    """
    return session.scalar(select(func.count()).select_from(Game)) or 0


def get_game_with_move_count(session: Session, game_id: uuid.UUID) -> tuple[Game, int] | None:
    """1局を、手数と組にして取り出す。

    Args:
        session: DBのセッション。
        game_id: 対局のID。

    Returns:
        対局と手数の組。ない対局ならNone。
    """
    row = session.execute(_select_games_with_move_count().where(Game.game_id == game_id)).one_or_none()
    if row is None:
        return None
    game, move_count = row
    return game, move_count


def search_position(session: Session, position_hash: int, limit: int, offset: int) -> list[tuple[Game, int]]:
    """その局面が現れた手を、対局と手数の組にして区切って取り出す。

    対局の登録日時の降順に並べ、同じなら対局のIDの順、同じ対局の中では手数の順にする。

    Args:
        session: DBのセッション。
        position_hash: 探す局面のハッシュ。
        limit: 取り出す数の上限。
        offset: 先頭から飛ばす数。

    Returns:
        対局と、その局面になった手数の組。
    """
    statement = (
        select(Game, Move.move_number)
        .join(Move, Move.game_id == Game.game_id)
        .where(Move.position_hash == position_hash)
        .order_by(Game.created_at.desc(), Game.game_id, Move.move_number)
        .limit(limit)
        .offset(offset)
    )
    return [(game, move_number) for game, move_number in session.execute(statement).all()]


def summarize_position(session: Session, position_hash: int) -> tuple[int, dict[str, int]]:
    """局面の出現回数と、勝敗別の対局数を同じ検索条件で集計する。

    同じ対局に同じ局面が2回現れた場合、出現回数は2、対局数は1と数える。

    Args:
        session: DBのセッション。
        position_hash: 集計する局面のハッシュ。

    Returns:
        1つ目の要素は局面の総出現回数、2つ目は対局結果をキー、対局数を値とする辞書。
        該当する対局がない結果は辞書に含めない。局面が一度も現れなければ `(0, {})` を返す。
    """
    statement = (
        select(Game.result, func.count(), func.count(distinct(Game.game_id)))
        .join(Move, Move.game_id == Game.game_id)
        .where(Move.position_hash == position_hash)
        .group_by(Game.result)
    )
    total = 0
    counts = {}
    for result, occurrences, games in session.execute(statement):
        total += occurrences
        counts[result] = games
    return total, counts
