# Copyright (C) 2026 Said-Ay
# SPDX-License-Identifier: GPL-3.0-only

"""result.pyのテスト。"""

import pytest

from shogi_kif_search.kif import KifGame
from shogi_kif_search.result import GameResult, judge_result

# 終局の行の手数。奇数は先手の番、偶数は後手の番
BLACK_TO_MOVE = 77
WHITE_TO_MOVE = 76


def _game(end_word: str | None, end_move_number: int | None) -> KifGame:
    """終局の情報だけを持つ棋譜を作る。結果は指し手に関係しないので、指し手は空にする。"""
    return KifGame(handicap="平手", moves=(), end_word=end_word, end_move_number=end_move_number)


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
    assert judge_result(_game(end_word, BLACK_TO_MOVE)) == black_to_move
    assert judge_result(_game(end_word, WHITE_TO_MOVE)) == white_to_move


def test_judge_result_without_end_line() -> None:
    """終局の行がない棋譜は unknown になることを確認する。"""
    assert judge_result(_game(None, None)) == "unknown"
