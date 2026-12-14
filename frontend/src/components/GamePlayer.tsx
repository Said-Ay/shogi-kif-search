// Copyright (C) 2026 Said-Ay
// SPDX-License-Identifier: GPL-3.0-only

import { Button, Group, Stack, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useEffect, useState } from "react";
import { ApiError, fetchGameMoves } from "../api";
import { absoluteGameUrl } from "../navigation";
import { parseSfen } from "../shogi/sfen";
import { Board } from "./Board";
import { Hand } from "./Hand";

const INITIAL_SFEN =
  "lnsgkgsnl/1r5b1/ppppppppp/9/9/9/PPPPPPPPP/1B5R1/LNSGKGSNL b -";

type GamePlayerProps = {
  /** 再生する対局の ID */
  gameId: string;
  /** 最初に表示する手数。対局の手数より大きければ最後の手にする */
  initialMove: number;
};

/** 対局を API から読み込み、前へ・次へで1手ずつ再生する */
export function GamePlayer({ gameId, initialMove }: GamePlayerProps) {
  const [sfens, setSfens] = useState<string[]>([INITIAL_SFEN]);
  const [error, setError] = useState<string | null>(null);
  const [moveNumber, setMoveNumber] = useState(initialMove);
  useEffect(() => {
    fetchGameMoves(gameId)
      .then((moves) => {
        setSfens([INITIAL_SFEN, ...moves.map((move) => move.sfen)]);
        // URL の手数が対局の手数を超えていたら、最後の手にする
        setMoveNumber((current) => Math.min(current, moves.length));
      })
      .catch((e: unknown) =>
        setError(
          e instanceof ApiError
            ? `対局を読み込めませんでした（${e.status}）`
            : "対局を読み込めませんでした",
        ),
      );
  }, [gameId]);
  const lastMoveNumber = sfens.length - 1;
  const shownMove = Math.min(moveNumber, lastMoveNumber);
  const position = parseSfen(sfens[shownMove]);
  return (
    <>
      {error && <Text c="red">{error}</Text>}
      <Group justify="space-between" my="sm">
        <Group>
          <Button
            variant="default"
            onClick={() => setMoveNumber(shownMove - 1)}
            disabled={shownMove === 0}
          >
            前へ
          </Button>
          <Text>{shownMove}手目</Text>
          <Button
            variant="default"
            onClick={() => setMoveNumber(shownMove + 1)}
            disabled={shownMove === lastMoveNumber}
          >
            次へ
          </Button>
        </Group>
        <Button
          variant="light"
          onClick={() => {
            navigator.clipboard
              .writeText(absoluteGameUrl(gameId, shownMove))
              .then(() =>
                notifications.show({
                  message: "この局面の URL をコピーしました",
                  autoClose: 3000,
                }),
              )
              .catch(() =>
                notifications.show({
                  color: "red",
                  message: "URL をコピーできませんでした",
                }),
              );
          }}
        >
          この局面の URL をコピー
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
