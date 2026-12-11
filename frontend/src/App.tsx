import { Button, Container, Group, Stack, Text, Title } from "@mantine/core";
import { useState } from "react";
import { Board } from "./components/Board";
import { Hand } from "./components/Hand";
import { parseSfen } from "./shogi/sfen";

/** 動作の確認用。初期局面、▲7六歩、△3四歩。sfens[n] が n 手目の局面。API につないだら差し替える */
const SAMPLE_SFENS = [
  "lnsgkgsnl/1r5b1/ppppppppp/9/9/9/PPPPPPPPP/1B5R1/LNSGKGSNL b -",
  "lnsgkgsnl/1r5b1/ppppppppp/9/9/2P6/PP1PPPPPP/1B5R1/LNSGKGSNL w -",
  "lnsgkgsnl/1r5b1/pppppp1pp/6p2/9/2P6/PP1PPPPPP/1B5R1/LNSGKGSNL b -",
];

function App() {
  const [moveNumber, setMoveNumber] = useState(0);
  const lastMoveNumber = SAMPLE_SFENS.length - 1;
  const position = parseSfen(SAMPLE_SFENS[moveNumber]);
  return (
    <Container py="md">
      <Title order={1}>shogi-kif-search</Title>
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
