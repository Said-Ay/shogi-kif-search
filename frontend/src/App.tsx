// Copyright (C) 2026 Said-Ay
// SPDX-License-Identifier: GPL-3.0-only

import { Container, Stack, Title } from "@mantine/core";
import { useState } from "react";
import { GameList } from "./components/GameList";
import { GamePlayer } from "./components/GamePlayer";
import { UploadForm } from "./components/UploadForm";
import { openGame } from "./navigation";

function App() {
  const [uploadCount, setUploadCount] = useState(0);
  const params = new URLSearchParams(window.location.search);
  const gameId = params.get("game");
  const rawMove = Number(params.get("move"));
  const initialMove = Number.isInteger(rawMove) && rawMove >= 0 ? rawMove : 0;
  return (
    <Container py="md">
      <Title order={1}>shogi-kif-search</Title>
      {gameId === null ? (
        <Stack gap="xl">
          <UploadForm
            onUploaded={() => {
              setUploadCount((prev) => prev + 1);
            }}
          />
          <GameList onSelect={openGame} reloadKey={uploadCount} />
        </Stack>
      ) : (
        <GamePlayer gameId={gameId} initialMove={initialMove} />
      )}
    </Container>
  );
}

export default App;
