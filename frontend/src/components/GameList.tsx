// Copyright (C) 2026 Said-Ay
// SPDX-License-Identifier: GPL-3.0-only

import { Pagination, Stack, Table, Text, Title } from "@mantine/core";
import { useEffect, useState } from "react";
import { ApiError, fetchGames } from "../api";
import type { GameList as GameListResponse } from "../api";
import { myResultLabel } from "../shogi/gameResult";

/** 1ページに出す対局の数 */
const PAGE_SIZE = 20;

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
    fetchGames(PAGE_SIZE, (page - 1) * PAGE_SIZE)
      .then((list) => {
        setData(list);
        setError(null);
      })
      .catch((e: unknown) => {
        setError(
          e instanceof ApiError
            ? `一覧を読み込めませんでした（${e.status}）`
            : "一覧を読み込めませんでした",
        );
      });
  }, [page, reloadKey]);

  return (
    <Stack>
      <Title order={2}>登録した棋譜</Title>
      {error && <Text c="red">{error}</Text>}
      {data !== null && data.total === 0 && (
        <Text c="dimmed">まだ棋譜が登録されていません</Text>
      )}
      {data !== null && data.total > 0 && (
        <>
          <Table highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>登録日時</Table.Th>
                <Table.Th>自分</Table.Th>
                <Table.Th>手数</Table.Th>
                <Table.Th>結果</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {data.games.map((game) => (
                <Table.Tr
                  key={game.game_id}
                  style={{ cursor: "pointer" }}
                  onClick={() => onSelect(game.game_id)}
                >
                  <Table.Td>
                    {new Date(game.created_at).toLocaleString("ja-JP")}
                  </Table.Td>
                  <Table.Td>
                    {game.my_side === "black" ? "先手" : "後手"}
                  </Table.Td>
                  <Table.Td>{game.move_count}手</Table.Td>
                  <Table.Td>
                    {myResultLabel(game.result, game.my_side)}
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
          {data.total > PAGE_SIZE && (
            <Pagination
              value={page}
              onChange={setPage}
              total={Math.ceil(data.total / PAGE_SIZE)}
            />
          )}
        </>
      )}
    </Stack>
  );
}
