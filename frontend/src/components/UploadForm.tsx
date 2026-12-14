// Copyright (C) 2026 Said-Ay
// SPDX-License-Identifier: GPL-3.0-only

import { Button, FileInput, SegmentedControl, Stack } from "@mantine/core";
import { useState } from "react";
import type { Side } from "../shogi/sfen";

type UploadFormProps = {
  /** 登録が終わったときに、返ってきた対局の ID を受け取る */
  onUploaded: (gameId: string) => void;
};

export function UploadForm({ onUploaded }: UploadFormProps) {
  const [kifFile, setKifFile] = useState<File | null>(null);
  const [mySide, setMySide] = useState<Side>("black");

  return (
    <Stack>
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
      <Button disabled={kifFile === null} onClick={() => onUploaded("gameId")}>
        登録
      </Button>
    </Stack>
  );
}
