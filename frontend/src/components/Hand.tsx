// Copyright (C) 2026 Said-Ay
// SPDX-License-Identifier: GPL-3.0-only

import { pieceImageUrl } from "../shogi/pieceImageUrl";
import type { HandKind, Side } from "../shogi/sfen";

type HandProps = {
  hand: Record<HandKind, number>;
  side: Side;
};

const ORDER: HandKind[] = ["R", "B", "G", "S", "N", "L", "P"];

/** 横幅は Board と同じ（盤の画像 439.215 ＋ 左右の余白 20×2）。並べたときに盤と端がそろう */
const WIDTH = 479.215;
const MARGIN = 20;
/** 駒の大きさも Board と同じ（マスの幅 47.4386 の 96%、画像の縦横比 140:148） */
const PIECE_WIDTH = 47.4386 * 0.96;
const PIECE_HEIGHT = (PIECE_WIDTH * 148) / 140;
const PADDING = 4;
const HEIGHT = PIECE_HEIGHT + PADDING * 2;
/** 駒1種類ぶんの幅。7種類がちょうど収まる */
const SLOT = (WIDTH - MARGIN * 2) / ORDER.length;

const KOMADAI_COLOR = "#E9CB8B";
const KOMADAI_EDGE = "#C9A462";
const COUNT_COLOR = "#2B1F12";

/** 先手は左から、後手は右から並べる（盤をはさんで点対称になる） */
export function Hand({ hand, side }: HandProps) {
  const owned = ORDER.filter((kind) => hand[kind] > 0);
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      style={{ width: "100%", maxWidth: WIDTH, height: "auto" }}
      role="img"
      aria-label={side === "black" ? "先手の持ち駒" : "後手の持ち駒"}
    >
      <rect
        x={MARGIN}
        width={WIDTH - MARGIN * 2}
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
            : WIDTH - MARGIN - (n + 1) * SLOT;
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
