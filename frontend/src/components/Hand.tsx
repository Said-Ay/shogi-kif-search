// Copyright (C) 2026 Said-Ay
// SPDX-License-Identifier: GPL-3.0-only

import { pieceImageUrl } from "../shogi/pieceImageUrl";
import type { HandKind, Side } from "../shogi/sfen";

import {
  BOARD_IMAGE,
  MARGIN,
  PIECE_WIDTH,
  PIECE_HEIGHT,
  TOTAL_WIDTH,
} from "./boardLayout";

type HandProps = {
  hand: Record<HandKind, number>;
  side: Side;
};

const ORDER: HandKind[] = ["R", "B", "G", "S", "N", "L", "P"];

const PADDING = 4;
const HEIGHT = PIECE_HEIGHT + PADDING * 2;
/** 駒1種類ぶんの幅。7種類がちょうど収まる */
const SLOT = BOARD_IMAGE.width / ORDER.length;

const KOMADAI_COLOR = "#E9CB8B";
const KOMADAI_EDGE = "#C9A462";
const COUNT_COLOR = "#2B1F12";

/** 先手は左から、後手は右から並べる（盤をはさんで点対称になる） */
export function Hand({ hand, side }: HandProps) {
  const owned = ORDER.filter((kind) => hand[kind] > 0);
  return (
    <svg
      viewBox={`0 0 ${TOTAL_WIDTH} ${HEIGHT}`}
      style={{ width: "100%", maxWidth: TOTAL_WIDTH, height: "auto" }}
      role="img"
      aria-label={side === "black" ? "先手の持ち駒" : "後手の持ち駒"}
    >
      <rect
        x={MARGIN}
        width={BOARD_IMAGE.width}
        height={HEIGHT}
        rx={4}
        fill={KOMADAI_COLOR}
        stroke={KOMADAI_EDGE}
      />
      {owned.map((kind, n) => {
        const count = hand[kind];
        const slotLeft =
          side === "black"
            ? MARGIN + n * SLOT
            : TOTAL_WIDTH - MARGIN - (n + 1) * SLOT;
        const pieceX =
          side === "black"
            ? slotLeft + PADDING
            : slotLeft + SLOT - PADDING - PIECE_WIDTH;
        return (
          <g key={kind}>
            <image
              href={pieceImageUrl({ kind, side, promoted: false })}
              x={pieceX}
              y={PADDING}
              width={PIECE_WIDTH}
              height={PIECE_HEIGHT}
            />
            {count >= 2 && (
              <text
                x={side === "black" ? pieceX + PIECE_WIDTH + 2 : pieceX - 2}
                y={PADDING + PIECE_HEIGHT - 4}
                textAnchor={side === "black" ? "start" : "end"}
                fontSize={15}
                fontWeight="bold"
                fill={COUNT_COLOR}
              >
                {count}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
