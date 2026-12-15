// Copyright (C) 2026 Said-Ay
// SPDX-License-Identifier: GPL-3.0-only

/** 盤の画像（light_458x500.svg）の大きさと、その中の罫線の位置。SVG の座標から測った値 */
export const BOARD_IMAGE = { width: 439.215, height: 479.792 };
export const GRID = {
  left: 6.4025,
  top: 6.13,
  cellWidth: 47.4386,
  cellHeight: 51.9618,
};

/** 駒の画像は 140×148。マスの幅より少しだけ小さく置く */
export const PIECE_WIDTH = GRID.cellWidth * 0.96;
export const PIECE_HEIGHT = (PIECE_WIDTH * 148) / 140;

/** 盤の外の余白。上に筋の数字、右に段の漢数字を書く */
export const MARGIN = 20;
export const TOTAL_WIDTH = BOARD_IMAGE.width + MARGIN * 2;
export const TOTAL_HEIGHT = BOARD_IMAGE.height + MARGIN * 2;
