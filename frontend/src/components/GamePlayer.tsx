// Copyright (C) 2026 Said-Ay
// SPDX-License-Identifier: GPL-3.0-only

import { Button, Group, Stack, Text } from "@mantine/core";
import { useEffect, useState } from "react";
import { parseSfen } from "../shogi/sfen";
import { Board } from "./Board";
import { Hand } from "./Hand";

const INITIAL_SFEN =
  "lnsgkgsnl/1r5b1/ppppppppp/9/9/9/PPPPPPPPP/1B5R1/LNSGKGSNL b -";

/** GET /api/games/{game_id}/moves の応答の1手 */
type Move = {
  move_number: number;
  move: string;
  time_seconds: number | null;
  position_hash: string;
  sfen: string;
};

type GamePlayerProps = {
  /** 再生する対局の ID。null なら初期局面だけを表示する */
  gameId: string | null;
};

/** 対局を API から読み込み、前へ・次へで1手ずつ再生する */
export function GamePlayer({ gameId }: GamePlayerProps) {
  const [sfens, setSfens] = useState<string[]>([INITIAL_SFEN]);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    // 対局を選んでいないときは、取りに行かずに初期局面だけを表示する
    if (gameId === null) {
      return;
    }
    fetch(`/api/games/${gameId}/moves`)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`対局を読み込めませんでした（${response.status}）`);
        }
        return response.json();
      })
      .then((data) =>
        setSfens([INITIAL_SFEN, ...data.moves.map((move: Move) => move.sfen)]),
      )
      .catch((e: Error) => setError(e.message));
  }, [gameId]);
  const [moveNumber, setMoveNumber] = useState(0);
  const lastMoveNumber = sfens.length - 1;
  const position = parseSfen(sfens[moveNumber]);
  return (
    <>
      {error && <Text c="red">{error}</Text>}
      <Group my="sm">
        <Button
          variant="default"
          onClick={() => setMoveNumber(moveNumber - 1)}
          disabled={moveNumber === 0}
        >
          前へ
        </Button>
        <Text>{moveNumber}手目</Text>
        <Button
          variant="default"
          onClick={() => setMoveNumber(moveNumber + 1)}
          disabled={moveNumber === lastMoveNumber}
        >
          次へ
        </Button>
      </Group>
      <Stack>
        <Hand side="white" hand={position.hands.white} />
        <Board position={position} />
        <Hand side="black" hand={position.hands.black} />
      </Stack>
    </>
  );
}
