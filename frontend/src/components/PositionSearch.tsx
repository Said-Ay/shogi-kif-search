// Copyright (C) 2026 Said-Ay
// SPDX-License-Identifier: GPL-3.0-only

import { Button, Stack, Text } from "@mantine/core";
import { useEffect, useRef, useState } from "react";
import {
  apiErrorMessage,
  searchPosition,
  type PositionSearchResult,
} from "../api";
import { openGame, rememberMove } from "../navigation";
import { GameTable } from "./GameTable";

type PositionSearchProps = {
  gameId: string;
  moveNumber: number;
  positionHash: string | null;
};

export function PositionSearch({
  gameId,
  moveNumber,
  positionHash,
}: PositionSearchProps) {
  const [page, setPage] = useState(1);
  const [data, setData] = useState<PositionSearchResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  async function search(nextPage: number) {
    if (positionHash === null) return;
    // ページを続けて切り替えたら、最後に選んだページだけを反映する。
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    const { signal } = controller;
    setLoading(true);
    try {
      const result = await searchPosition(positionHash, nextPage, signal);
      if (signal.aborted) return;
      setData(result);
      setPage(nextPage);
      setError(null);
    } catch (e) {
      if (!signal.aborted) setError(apiErrorMessage(e, "検索できませんでした"));
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }

  return (
    <Stack>
      <Button
        variant="light"
        disabled={positionHash === null}
        loading={loading}
        onClick={() => search(1)}
      >
        この局面を検索
      </Button>
      {error && <Text c="red">{error}</Text>}
      {data !== null && (
        <>
          <Text>
            この局面は {data.summary.games}局に現れました（先手勝ち{" "}
            {data.summary.black_win}・後手勝ち {data.summary.white_win}
            ・引き分け {data.summary.draw}・不明 {data.summary.unknown}）
          </Text>
          <GameTable
            rows={data.occurrences}
            total={data.total}
            page={page}
            onPageChange={search}
            isCurrent={(row) =>
              row.game_id === gameId && row.move_number === moveNumber
            }
            onSelect={(row) => {
              // 「戻る」で今の局面に戻れるよう、移る前に手数をURLに入れる。
              rememberMove(gameId, moveNumber);
              openGame(row.game_id, row.move_number);
            }}
          />
        </>
      )}
    </Stack>
  );
}
