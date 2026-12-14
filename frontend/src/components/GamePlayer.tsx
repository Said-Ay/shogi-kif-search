// Copyright (C) 2026 Said-Ay
// SPDX-License-Identifier: GPL-3.0-only

import { Button, Group, Stack, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useEffect, useState } from "react";
import { ApiError, fetchGameMoves } from "../api";
import type { MoveResponse } from "../api";
import { absoluteGameUrl, openHome, rememberMove } from "../navigation";
import { parseSfen } from "../shogi/sfen";
import { Board } from "./Board";
import { Hand } from "./Hand";
import { PositionSearch } from "./PositionSearch";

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
  // 1手目以降の手。0手目（初期局面）は API から届かないので含まない
  const [moves, setMoves] = useState<MoveResponse[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [moveNumber, setMoveNumber] = useState(initialMove);
  useEffect(() => {
    fetchGameMoves(gameId)
      .then((moves) => {
        setMoves(moves);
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
  const lastMoveNumber = moves.length;
  const shownMove = Math.min(moveNumber, lastMoveNumber);
  // n手目の局面は moves[n - 1] にある。0手目は初期局面で、検索はしない
  const shownMoveData = shownMove === 0 ? null : moves[shownMove - 1];
  const position = parseSfen(shownMoveData?.sfen ?? INITIAL_SFEN);
  return (
    <>
      <Button
        variant="subtle"
        px={0}
        onClick={() => {
          // 「進む」で戻ってきたとき、今の手数から表示できるように、移る前に URL に入れる（decisions #83）
          rememberMove(gameId, shownMove);
          openHome();
        }}
      >
        ← 一覧に戻る
      </Button>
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
      {/* key に手数を渡し、手数が変わったら作り直して前の検索結果を消す */}
      <PositionSearch
        key={shownMove}
        gameId={gameId}
        moveNumber={shownMove}
        positionHash={shownMoveData?.position_hash ?? null}
      />
    </>
  );
}
