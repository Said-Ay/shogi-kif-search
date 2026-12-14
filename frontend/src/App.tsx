// Copyright (C) 2026 Said-Ay
// SPDX-License-Identifier: GPL-3.0-only

import { Container, Title } from "@mantine/core";
import { GamePlayer } from "./components/GamePlayer";
import { UploadForm } from "./components/UploadForm";

function App() {
  // 表示する対局は URL の ?game=<game_id> で表す。なければ null
  const gameId = new URLSearchParams(window.location.search).get("game");
  return (
    <Container py="md">
      <Title order={1}>shogi-kif-search</Title>
      <UploadForm onUploaded={(game_id) => console.log(game_id)} />
      <GamePlayer gameId={gameId} />
    </Container>
  );
}

export default App;
