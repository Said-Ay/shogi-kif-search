import { Container, Title } from "@mantine/core";
import { Board } from "./components/Board";
import { parseSfen } from "./shogi/sfen";

/** 見た目の確認用。後手の成駒と、2文字の成駒を置いた局面 */
const SAMPLE_SFEN =
  "l+n1gkg1+rl/1r4s2/p1ppppbpp/9/1p7/2P6/PP1PPPPPP/1B3+S1R1/LNSGKG1N+L w 2Pp";

function App() {
  return (
    <Container py="md">
      <Title order={1}>shogi-kif-search</Title>
      <Board position={parseSfen(SAMPLE_SFEN)} />
    </Container>
  );
}

export default App;
