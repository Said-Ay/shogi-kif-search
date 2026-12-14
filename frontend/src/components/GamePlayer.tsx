// Copyright (C) 2026 Said-Ay
// SPDX-License-Identifier: GPL-3.0-only

import { Button, Group, Stack, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { absoluteGameUrl, openHome, rememberMove } from "../navigation";
import { Board } from "./Board";
import { Hand } from "./Hand";
import { PositionSearch } from "./PositionSearch";
import { useGamePlayback } from "./useGamePlayback";

async function copyPositionUrl(gameId: string, moveNumber: number) {
  try {
    await navigator.clipboard.writeText(absoluteGameUrl(gameId, moveNumber));
    notifications.show({
      message: "この局面の URL をコピーしました",
      autoClose: 3000,
    });
  } catch {
    notifications.show({
      color: "red",
      message: "URL をコピーできませんでした",
    });
  }
}

type GamePlayerProps = {
  /** 再生する対局の ID */
  gameId: string;
  /** 最初に表示する手数。対局の手数より大きければ最後の手にする */
  initialMove: number;
};

/** 対局を API から読み込み、前へ・次へで1手ずつ再生する */
export function GamePlayer({ gameId, initialMove }: GamePlayerProps) {
  const {
    error,
    shownMove,
    lastMoveNumber,
    position,
    positionHash,
    setMoveNumber,
  } = useGamePlayback(gameId, initialMove);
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
          onClick={() => copyPositionUrl(gameId, shownMove)}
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
        positionHash={positionHash}
      />
    </>
  );
}
