// Copyright (C) 2026 Said-Ay
// SPDX-License-Identifier: GPL-3.0-only

import {
  Button,
  FileInput,
  SegmentedControl,
  Stack,
  Text,
} from "@mantine/core";
import { useState } from "react";
import { ApiError, createGame } from "../api";
import type { Side } from "../shogi/sfen";
import { decodeKif } from "../shogi/decodeKif";
import { stripPersonalInfo } from "../shogi/stripPersonalInfo";

type UploadFormProps = {
  /** 登録が終わったときに、返ってきた対局の ID を受け取る */
  onUploaded: (gameId: string) => void;
};

/** KIF ファイルと、自分が先手か後手かを選んで登録するフォーム */
export function UploadForm({ onUploaded }: UploadFormProps) {
  const [kifFile, setKifFile] = useState<File | null>(null);
  const [mySide, setMySide] = useState<Side>("black");
  const [error, setError] = useState<string | null>(null);

  return (
    <Stack>
      {error && <Text c="red">{error}</Text>}
      <FileInput
        label="棋譜ファイル（KIF）"
        accept=".kif"
        value={kifFile}
        onChange={setKifFile}
        placeholder="KIFファイルを選ぶ"
      />
      <SegmentedControl
        data={[
          { label: "先手", value: "black" },
          { label: "後手", value: "white" },
        ]}
        value={mySide}
        onChange={setMySide}
      />
      <Button
        disabled={kifFile === null}
        onClick={async () => {
          if (kifFile === null) return;
          setError(null);
          const bytes = await kifFile.arrayBuffer();
          const kif = decodeKif(bytes);
          let strippedKif: string;
          try {
            strippedKif = stripPersonalInfo(kif);
          } catch (e) {
            setError(e instanceof Error ? e.message : "登録できませんでした");
            return;
          }
          let gameId: string;
          try {
            gameId = await createGame(strippedKif, mySide);
          } catch (e) {
            // KIF として読めない棋譜なら 400 が返る
            setError(
              e instanceof ApiError
                ? `登録できませんでした（${e.status}）`
                : "登録できませんでした",
            );
            return;
          }
          onUploaded(gameId);
        }}
      >
        登録
      </Button>
    </Stack>
  );
}
