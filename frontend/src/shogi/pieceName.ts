// Copyright (C) 2026 Said-Ay
// SPDX-License-Identifier: GPL-3.0-only

import type { Piece } from "./sfen";

export function pieceName(piece: Piece): string {
  if (piece.promoted) {
    switch (piece.kind) {
      case "R":
        return "龍";
      case "B":
        return "馬";
      case "S":
        return "成銀";
      case "N":
        return "成桂";
      case "L":
        return "成香";
      case "P":
        return "と";
      default:
        throw new Error(`Unknown promoted piece type: ${piece.kind}`);
    }
  } else {
    switch (piece.kind) {
      case "K":
        if (piece.side === "black") {
          return "王";
        } else {
          return "玉";
        }
      case "R":
        return "飛";
      case "B":
        return "角";
      case "G":
        return "金";
      case "S":
        return "銀";
      case "N":
        return "桂";
      case "L":
        return "香";
      case "P":
        return "歩";
      default:
        throw new Error(`Unknown piece type: ${piece.kind}`);
    }
  }
}
