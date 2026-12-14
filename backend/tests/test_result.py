# Copyright (C) 2026 Said-Ay
# SPDX-License-Identifier: GPL-3.0-only

"""result.pyのテスト。"""

import pytest

from shogi_kif_search.kif import parse_kif
from shogi_kif_search.result import GameResult, judge_result


@pytest.mark.parametrize(
    ("end_word", "black_to_move", "white_to_move"),
    [
        ("投了", "white_win", "black_win"),
        ("反則負け", "white_win", "black_win"),
        ("切れ負け", "white_win", "black_win"),
        ("詰み", "white_win", "black_win"),
        ("反則勝ち", "black_win", "white_win"),
        ("入玉勝ち", "black_win", "white_win"),
        ("持将棋", "draw", "draw"),
        ("千日手", "draw", "draw"),
        ("不戦勝", "black_win", "black_win"),
        ("不戦敗", "white_win", "white_win"),
        ("中断", "unknown", "unknown"),
        ("不詰", "unknown", "unknown"),
    ],
)
def test_judge_result(end_word: str, black_to_move: GameResult, white_to_move: GameResult) -> None:
    """12個の終局の言葉それぞれで、手番が先手のときと後手のときの結果を確認する。"""
    black = parse_kif(f"1 {end_word}\n")
    white = parse_kif(f"1 ７六歩(77)\n2 {end_word}\n")
    assert (black.end_word, black.end_move_number) == (end_word, 1)
    assert (white.end_word, white.end_move_number) == (end_word, 2)
    assert judge_result(black) == black_to_move
    assert judge_result(white) == white_to_move


def test_judge_result_without_end_line() -> None:
    """終局の行がない棋譜は unknown になることを確認する。"""
    assert judge_result(parse_kif("1 ７六歩(77)\n")) == "unknown"
