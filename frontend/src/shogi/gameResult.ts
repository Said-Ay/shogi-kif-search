// Copyright (C) 2026 Said-Ay
// SPDX-License-Identifier: GPL-3.0-only

import type { GameResult } from "../api";
import type { Side } from "./sfen";

/**
 * 盤上の結果と自分の先後から、自分から見た結果の表示名を返す。
 *
 * 盤上の結果は「先手勝ち」などで持ち、勝ち・負けはここで出す。
 */
export function myResultLabel(result: GameResult, mySide: Side): string {
  switch (result) {
    case "black_win":
      return mySide === "black" ? "勝ち" : "負け";
    case "white_win":
      return mySide === "white" ? "勝ち" : "負け";
    case "draw":
      return "引き分け";
    case "unknown":
      return "不明";
  }
}
