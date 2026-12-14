# Copyright (C) 2026 Said-Ay
# SPDX-License-Identifier: GPL-3.0-only

"""棋譜の終局の情報から、盤上の結果を決める。"""

from typing import TYPE_CHECKING, Literal

if TYPE_CHECKING:
    from shogi_kif_search.kif import KifGame

# 盤上の結果。自分から見た勝ち・負けは、my_side と組み合わせて表示側で出す
type GameResult = Literal["black_win", "white_win", "draw", "unknown"]

# 手番側(終局の行の手数を指す番だった側)の勝ち。反則勝ちは、直前に指した相手が反則をした
_MOVER_WINS = frozenset({"反則勝ち", "入玉勝ち"})
# 手番側の負け。切れ負けは、時計が動いている手番側の時間が切れる。詰みは、指す番の側が詰んでいる
_MOVER_LOSES = frozenset({"投了", "反則負け", "切れ負け", "詰み"})
# 手番に関係なく結果が決まる言葉。千日手は、連続王手で負けになる場合は反則負けで書かれるので引き分け。
# 不戦勝と不戦敗は、手番側ではなく先手(上手)が主語になる
_FIXED_RESULTS: dict[str, GameResult] = {
    "持将棋": "draw",
    "千日手": "draw",
    "不戦勝": "black_win",
    "不戦敗": "white_win",
}


def judge_result(game: KifGame) -> GameResult:
    """棋譜の終局の言葉と手数から、盤上の結果を決める。

    Args:
        game: 結果を決める棋譜。

    Returns:
        先手の勝ちなら `black_win`、後手の勝ちなら `white_win`、引き分けなら `draw`、
        決められなければ `unknown`。
    """
    word = game.end_word
    number = game.end_move_number
    if word is None or number is None:
        return "unknown"
    if word in _FIXED_RESULTS:
        return _FIXED_RESULTS[word]
    mover_wins: GameResult
    mover_loses: GameResult
    mover_wins, mover_loses = ("black_win", "white_win") if number % 2 == 1 else ("white_win", "black_win")
    if word in _MOVER_WINS:
        return mover_wins
    if word in _MOVER_LOSES:
        return mover_loses
    return "unknown"
