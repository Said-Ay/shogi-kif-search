// Copyright (C) 2026 Said-Ay
// SPDX-License-Identifier: GPL-3.0-only

import {
  Button,
  FileInput,
  SegmentedControl,
  Stack,
  Text,
  Textarea,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useState } from "react";
import { apiErrorMessage, createGame } from "../api";
import { openGame } from "../navigation";
import type { Side } from "../shogi/sfen";
import { decodeKif } from "../shogi/decodeKif";
import { KifFormatError, stripPersonalInfo } from "../shogi/stripPersonalInfo";

type UploadFormProps = {
  /** 登録が終わったときに、返ってきた対局の ID を受け取る */
  onUploaded: (gameId: string) => void;
};

/** どちらの入力方法でも、送信前に同じ匿名化処理を通す。 */
async function prepareKif(input: File | string): Promise<string> {
  const text =
    typeof input === "string" ? input : decodeKif(await input.arrayBuffer());
  return stripPersonalInfo(text);
}

function notifyUploaded(gameId: string) {
  notifications.show({
    title: "登録しました",
    message: (
      <Button size="xs" variant="light" onClick={() => openGame(gameId)}>
        対局へ移動
      </Button>
    ),
    autoClose: 5000,
  });
}

export function UploadForm({ onUploaded }: UploadFormProps) {
  const [kifFile, setKifFile] = useState<File | null>(null);
  const [mySide, setMySide] = useState<Side>("black");
  const [error, setError] = useState<string | null>(null);
  const [inputMode, setInputMode] = useState<"paste" | "file">("paste");
  const [saving, setSaving] = useState(false);
  const [textInputValue, setTextInputValue] = useState("");

  const input = inputMode === "paste" ? textInputValue : kifFile;
  const empty =
    input === null || (typeof input === "string" && input.trim() === "");

  async function upload() {
    if (empty || saving) return;
    setSaving(true);
    setError(null);
    try {
      const kif = await prepareKif(input);
      const gameId = await createGame(kif, mySide);
      onUploaded(gameId);
      setKifFile(null);
      setTextInputValue("");
      notifyUploaded(gameId);
    } catch (e) {
      setError(
        e instanceof KifFormatError
          ? e.message
          : apiErrorMessage(e, "登録できませんでした"),
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Stack>
      {error && <Text c="red">{error}</Text>}
      <SegmentedControl
        data={[
          { label: "テキストを貼り付け", value: "paste" },
          { label: "ファイルをアップロード", value: "file" },
        ]}
        value={inputMode}
        onChange={setInputMode}
      />
      {inputMode === "paste" ? (
        <Textarea
          label="棋譜テキスト（KIF）"
          autosize
          minRows={6}
          maxRows={20}
          value={textInputValue}
          onChange={(e) => setTextInputValue(e.currentTarget.value)}
          placeholder="KIFテキストを貼り付ける"
        />
      ) : (
        <FileInput
          label="棋譜ファイル（KIF）"
          accept=".kif,.kifu,.txt"
          value={kifFile}
          onChange={setKifFile}
          placeholder="KIFファイルを選ぶ"
        />
      )}
      <SegmentedControl
        data={[
          { label: "先手", value: "black" },
          { label: "後手", value: "white" },
        ]}
        value={mySide}
        onChange={setMySide}
      />
      <Button loading={saving} disabled={empty} onClick={upload}>
        登録
      </Button>
    </Stack>
  );
}
