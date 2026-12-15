// Copyright (C) 2026 Said-Ay
// SPDX-License-Identifier: GPL-3.0-only

import { useEffect, useState } from "react";
import { apiErrorMessage, fetchGameMoves, type MoveResponse } from "../api";
import { parseSfen } from "../shogi/sfen";

const INITIAL_SFEN =
  "lnsgkgsnl/1r5b1/ppppppppp/9/9/9/PPPPPPPPP/1B5R1/LNSGKGSNL b -";

/** APIの1手目以降の指し手に、画面の0手目（初期局面）を加えて再生する。 */
export function useGamePlayback(gameId: string, initialMove: number) {
  const [moves, setMoves] = useState<MoveResponse[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [moveNumber, setMoveNumber] = useState(initialMove);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    fetchGameMoves(gameId, signal)
      .then((data) => {
        if (!signal.aborted) setMoves(data);
      })
      .catch((e: unknown) => {
        if (!signal.aborted)
          setError(apiErrorMessage(e, "対局を読み込めませんでした"));
      });
    return () => controller.abort();
  }, [gameId]);

  // 読み込み中は初期局面、URLの手数が大きすぎるときは最終局面を表示する。
  const shownMove = Math.min(moveNumber, moves.length);
  const current = shownMove === 0 ? null : moves[shownMove - 1];
  return {
    error,
    shownMove,
    lastMoveNumber: moves.length,
    position: parseSfen(current?.sfen ?? INITIAL_SFEN),
    positionHash: current?.position_hash ?? null,
    setMoveNumber,
  };
}
