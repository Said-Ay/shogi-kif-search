# Copyright (C) 2026 Said-Ay
# SPDX-License-Identifier: GPL-3.0-only

"""game.pyのテスト。"""

from typing import TYPE_CHECKING

import pytest

from shogi_kif_search.game import iter_played_moves, iter_positions
from shogi_kif_search.kif import parse_kif, read_kif

if TYPE_CHECKING:
    from pathlib import Path

# 初期局面から76手目までの局面の数
EXPECTED_POSITIONS = 77


def test_iter_positions(game_001_path: Path) -> None:
    """テスト棋譜から局面を全部取り出せることを確認する。"""
    game = read_kif(game_001_path)
    positions = list(iter_positions(game))
    assert len(positions) == EXPECTED_POSITIONS
    assert positions[0].move_number == 0
    assert positions[-1].move_number == EXPECTED_POSITIONS - 1


def test_iter_played_moves(game_001_path: Path) -> None:
    """指し手が1手目から順に、直後の局面と組になって取り出せることを確認する。"""
    game = read_kif(game_001_path)
    played = list(iter_played_moves(game))
    positions = list(iter_positions(game))
    assert [p.move for p in played] == list(game.moves)
    # 初期局面を除いた局面と、同じ順に対応する
    assert [p.after for p in played] == positions[1:]


def test_iter_positions_king_capture() -> None:
    """玉を取る手は、KeyErrorではなく何手目かが付いたValueErrorになることを確認する(#97)。"""
    # 5七の歩を、後手の玉がいる5一に動かす
    game = parse_kif("1 ５一歩(57)\n")
    with pytest.raises(ValueError, match=r"^1手目: 玉は取れません"):
        list(iter_positions(game))
