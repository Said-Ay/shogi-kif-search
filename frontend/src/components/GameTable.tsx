// Copyright (C) 2026 Said-Ay
// SPDX-License-Identifier: GPL-3.0-only

import { Badge, Pagination, Table } from "@mantine/core";
import { PAGE_SIZE, type GameSummary, type Occurrence } from "../api";
import { myResultLabel } from "../shogi/gameResult";

type GameTableProps<Row extends GameSummary | Occurrence> = {
  rows: Row[];
  total: number;
  page: number;
  onPageChange: (page: number) => void;
  onSelect: (row: Row) => void;
  isCurrent?: (row: Row) => boolean;
};

/** 対局一覧では総手数、検索結果ではその局面が現れた手数を表示する。 */
export function GameTable<Row extends GameSummary | Occurrence>({
  rows,
  total,
  page,
  onPageChange,
  onSelect,
  isCurrent,
}: GameTableProps<Row>) {
  return (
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
          {rows.map((row) => {
            const current = isCurrent?.(row);
            const occurrence = "move_number" in row;
            return (
              <Table.Tr
                key={
                  occurrence ? `${row.game_id}-${row.move_number}` : row.game_id
                }
                style={{ cursor: current ? "default" : "pointer" }}
                onClick={current ? undefined : () => onSelect(row)}
              >
                <Table.Td>
                  {new Date(row.created_at).toLocaleString("ja-JP")}
                </Table.Td>
                <Table.Td>{row.my_side === "black" ? "先手" : "後手"}</Table.Td>
                <Table.Td>
                  {occurrence
                    ? `${row.move_number}手目`
                    : `${row.move_count}手`}
                  {current && (
                    <Badge ml="xs" variant="light">
                      表示中
                    </Badge>
                  )}
                </Table.Td>
                <Table.Td>{myResultLabel(row.result, row.my_side)}</Table.Td>
              </Table.Tr>
            );
          })}
        </Table.Tbody>
      </Table>
      {total > PAGE_SIZE && (
        <Pagination
          value={page}
          onChange={onPageChange}
          total={Math.ceil(total / PAGE_SIZE)}
        />
      )}
    </>
  );
}
