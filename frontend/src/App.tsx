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
  // 表示する対局は URL の ?game=<game_id> で表す。なければ null で、登録の画面を出す
  const gameId = new URLSearchParams(window.location.search).get("game");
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
        <GamePlayer gameId={gameId} />
      )}
    </Container>
  );
}

export default App;
