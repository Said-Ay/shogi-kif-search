// Copyright (C) 2026 Said-Ay
// SPDX-License-Identifier: GPL-3.0-only

import { BOARD_SIZE, type Position } from "../shogi/sfen";
import { pieceImageUrl, IMAGE_DIR } from "../shogi/pieceImageUrl";
import {
  BOARD_IMAGE,
  GRID,
  MARGIN,
  PIECE_HEIGHT,
  PIECE_WIDTH,
  TOTAL_WIDTH,
  TOTAL_HEIGHT,
} from "./boardLayout";

const LABEL_COLOR = "#6B5843";
const KANJI_NUMBERS = ["一", "二", "三", "四", "五", "六", "七", "八", "九"];

type BoardProps = {
  position: Position;
};

/** 先手から見た向きで盤面を描く。board[i][j] の i が段（上から）、j が筋（９筋から） */
export function Board({ position }: BoardProps) {
  return (
    <svg
      viewBox={`0 0 ${TOTAL_WIDTH} ${TOTAL_HEIGHT}`}
      style={{ width: "100%", maxWidth: TOTAL_WIDTH, height: "auto" }}
      role="img"
      aria-label="将棋盤"
    >
      <Labels />
      <g transform={`translate(${MARGIN} ${MARGIN})`}>
        <image
          href={`${IMAGE_DIR}/board/light_458x500.svg`}
          width={BOARD_IMAGE.width}
          height={BOARD_IMAGE.height}
        />
        {position.board.map((row, i) =>
          row.map(
            (piece, j) =>
              piece && (
                <image
                  key={`${i}-${j}`}
                  href={pieceImageUrl(piece)}
                  x={cellCenterX(j) - PIECE_WIDTH / 2}
                  y={cellCenterY(i) - PIECE_HEIGHT / 2}
                  width={PIECE_WIDTH}
                  height={PIECE_HEIGHT}
                />
              ),
          ),
        )}
      </g>
    </svg>
  );
}

function cellCenterX(j: number): number {
  return GRID.left + GRID.cellWidth * (j + 0.5);
}

function cellCenterY(i: number): number {
  return GRID.top + GRID.cellHeight * (i + 0.5);
}

/** 上に筋（９〜１）、右に段（一〜九） */
function Labels() {
  return (
    <g fill={LABEL_COLOR} fontSize={13} textAnchor="middle">
      {KANJI_NUMBERS.map((kanji, n) => (
        <g key={kanji}>
          <text x={MARGIN + cellCenterX(n)} y={MARGIN - 6}>
            {BOARD_SIZE - n}
          </text>
          <text
            x={MARGIN + BOARD_IMAGE.width + MARGIN / 2}
            y={MARGIN + cellCenterY(n)}
            dominantBaseline="central"
          >
            {kanji}
          </text>
        </g>
      ))}
    </g>
  );
}
