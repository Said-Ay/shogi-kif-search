// Copyright (C) 2026 Said-Ay
// SPDX-License-Identifier: GPL-3.0-only

import type { Piece, PieceKind } from "./sfen";

/** 画像はsunfish-shogi/shogi-images、CC0 */
export const IMAGE_DIR = `${import.meta.env.BASE_URL}shogi-images`;

const NORMAL_NAMES: Record<Exclude<PieceKind, "K">, string> = {
  P: "pawn",
  L: "lance",
  N: "knight",
  S: "silver",
  G: "gold",
  B: "bishop",
  R: "rook",
};

const PROMOTED_NAMES: Partial<Record<PieceKind, string>> = {
  P: "prom_pawn",
  L: "prom_lance",
  N: "prom_knight",
  S: "prom_silver",
  B: "horse",
  R: "dragon",
};

export function pieceImageUrl(piece: Piece): string {
  let name: string | undefined;
  if (piece.promoted) {
    name = PROMOTED_NAMES[piece.kind];
  } else if (piece.kind === "K") {
    name = piece.side === "black" ? "king" : "king2"; //王は先手が king（王）、後手が king2（玉）
  } else {
    name = NORMAL_NAMES[piece.kind];
  }
  if (name === undefined) {
    throw new Error(`成れない駒が成っています。kind: ${piece.kind}`);
  }
  return `${IMAGE_DIR}/futamoji/${piece.side}_${name}.png`;
}
