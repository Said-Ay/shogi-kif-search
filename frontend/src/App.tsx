import { Button, Container, Group, Stack, Text, Title } from "@mantine/core";
import { useState, useEffect } from "react";
import { Board } from "./components/Board";
import { Hand } from "./components/Hand";
import { parseSfen } from "./shogi/sfen";

const INITIAL_SFEN =
  "lnsgkgsnl/1r5b1/ppppppppp/9/9/9/PPPPPPPPP/1B5R1/LNSGKGSNL b -";
type Move = {
  move_number: number;
  move: string;
  time_seconds: number | null;
  position_hash: string;
  sfen: string;
};

function App() {
  // 表示する対局は URL の ?game=<game_id> で表す。なければ null
  const gameId = new URLSearchParams(window.location.search).get("game");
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
    <Container py="md">
      <Title order={1}>shogi-kif-search</Title>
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
    </Container>
  );
}

export default App;
