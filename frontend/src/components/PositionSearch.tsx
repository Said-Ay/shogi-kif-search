// Copyright (C) 2026 Said-Ay
// SPDX-License-Identifier: GPL-3.0-only

import { Badge, Button, Pagination, Stack, Table, Text } from "@mantine/core";
import { useState } from "react";
import { ApiError, searchPosition } from "../api";
import type { PositionSearchResult } from "../api";
import { openGame, rememberMove } from "../navigation";
import { myResultLabel } from "../shogi/gameResult";

/** 1ページに出す手の数 */
const PAGE_SIZE = 20;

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

  function search(hash: string, nextPage: number) {
    setLoading(true);
    searchPosition(hash, PAGE_SIZE, (nextPage - 1) * PAGE_SIZE)
      .then((result) => {
        setData(result);
        setPage(nextPage);
        setError(null);
      })
      .catch((e: unknown) =>
        setError(
          e instanceof ApiError
            ? `検索できませんでした（${e.status}）`
            : "検索できませんでした",
        ),
      )
      .finally(() => setLoading(false));
  }

  return (
    <Stack>
      <Button
        variant="light"
        disabled={positionHash === null}
        loading={loading}
        onClick={() => {
          if (positionHash !== null) {
            search(positionHash, 1);
          }
        }}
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
              {data.occurrences.map((occurrence) => {
                // 表示中の局面そのものは、押しても同じ局面になるので押せなくする
                const isCurrent =
                  occurrence.game_id === gameId &&
                  occurrence.move_number === moveNumber;
                return (
                  <Table.Tr
                    key={`${occurrence.game_id}-${occurrence.move_number}`}
                    style={{ cursor: isCurrent ? "default" : "pointer" }}
                    onClick={
                      isCurrent
                        ? undefined
                        : () => {
                            // 「戻る」で今の局面に戻れるよう移る前に今の手数を URL に入れる
                            rememberMove(gameId, moveNumber);
                            openGame(
                              occurrence.game_id,
                              occurrence.move_number,
                            );
                          }
                    }
                  >
                    <Table.Td>
                      {new Date(occurrence.created_at).toLocaleString("ja-JP")}
                    </Table.Td>
                    <Table.Td>
                      {occurrence.my_side === "black" ? "先手" : "後手"}
                    </Table.Td>
                    <Table.Td>
                      {occurrence.move_number}手目
                      {isCurrent && (
                        <Badge ml="xs" variant="light">
                          表示中
                        </Badge>
                      )}
                    </Table.Td>
                    <Table.Td>
                      {myResultLabel(occurrence.result, occurrence.my_side)}
                    </Table.Td>
                  </Table.Tr>
                );
              })}
            </Table.Tbody>
          </Table>
          {data.total > PAGE_SIZE && positionHash !== null && (
            <Pagination
              value={page}
              onChange={(nextPage) => search(positionHash, nextPage)}
              total={Math.ceil(data.total / PAGE_SIZE)}
            />
          )}
        </>
      )}
    </Stack>
  );
}
