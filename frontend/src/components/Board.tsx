// Copyright (C) 2026 Said-Ay
// SPDX-License-Identifier: GPL-3.0-only

import type { Piece, PieceKind, Position } from "../shogi/sfen";

/** 画像は public/shogi-images/ に置いている（sunfish-shogi/shogi-images、CC0） */
const IMAGE_DIR = `${import.meta.env.BASE_URL}shogi-images`;

const BOARD_SIZE = 9;

/** 盤の画像（light_458x500.svg）の大きさと、その中の罫線の位置。SVG の座標から測った値 */
const BOARD_IMAGE = { width: 439.215, height: 479.792 };
const GRID = {
  left: 6.4025,
  top: 6.13,
  cellWidth: 47.4386,
  cellHeight: 51.9618,
};

/** 駒の画像は 140×148。マスの幅より少しだけ小さく置く */
const PIECE_WIDTH = GRID.cellWidth * 0.96;
const PIECE_HEIGHT = (PIECE_WIDTH * 148) / 140;

/** 盤の外の余白。上に筋の数字、右に段の漢数字を書く */
const MARGIN = 20;
const TOTAL_WIDTH = BOARD_IMAGE.width + MARGIN * 2;
const TOTAL_HEIGHT = BOARD_IMAGE.height + MARGIN * 2;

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

/** 画像のファイル名の駒の部分。王は先手が king（王）、後手が king2（玉） */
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

/** 駒の画像の URL。後手の画像は、はじめから逆さまに描いてある */
function pieceImageUrl(piece: Piece): string {
  let name: string | undefined;
  if (piece.promoted) {
    name = PROMOTED_NAMES[piece.kind];
  } else if (piece.kind === "K") {
    name = piece.side === "black" ? "king" : "king2";
  } else {
    name = NORMAL_NAMES[piece.kind];
  }
  if (name === undefined) {
    throw new Error(`成れない駒が成っています。kind: ${piece.kind}`);
  }
  return `${IMAGE_DIR}/futamoji/${piece.side}_${name}.png`;
}
