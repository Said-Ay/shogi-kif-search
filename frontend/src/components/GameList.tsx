// Copyright (C) 2026 Said-Ay
// SPDX-License-Identifier: GPL-3.0-only

import { Stack, Text, Title } from "@mantine/core";
import { useEffect, useState } from "react";
import {
  apiErrorMessage,
  fetchGames,
  type GameList as GameListResponse,
} from "../api";
import { GameTable } from "./GameTable";

type GameListProps = {
  /** 対局を選んだときに、その対局の ID を受け取る */
  onSelect: (gameId: string) => void;
  /** 値が変わると一覧を再読み込みする */
  reloadKey: number;
};

/** 登録した棋譜の一覧。新しい順に並べ、行を押すとその対局を選ぶ */
export function GameList({ onSelect, reloadKey }: GameListProps) {
  const [page, setPage] = useState(1);
  const [data, setData] = useState<GameListResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    fetchGames(page, signal)
      .then((list) => {
        if (signal.aborted) return;
        setData(list);
        setError(null);
      })
      .catch((e: unknown) => {
        if (!signal.aborted)
          setError(apiErrorMessage(e, "一覧を読み込めませんでした"));
      });
    return () => controller.abort();
  }, [page, reloadKey]);

  return (
    <Stack>
      <Title order={2}>登録した棋譜</Title>
      {error && <Text c="red">{error}</Text>}
      {data !== null && data.total === 0 && (
        <Text c="dimmed">まだ棋譜が登録されていません</Text>
      )}
      {data !== null && data.total > 0 && (
        <GameTable
          rows={data.games}
          total={data.total}
          page={page}
          onPageChange={setPage}
          onSelect={(game) => onSelect(game.game_id)}
        />
      )}
    </Stack>
  );
}
