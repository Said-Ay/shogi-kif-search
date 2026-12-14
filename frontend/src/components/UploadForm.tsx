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
import { ApiError, createGame } from "../api";
import { openGame } from "../navigation";
import type { Side } from "../shogi/sfen";
import { decodeKif } from "../shogi/decodeKif";
import { stripPersonalInfo } from "../shogi/stripPersonalInfo";

type UploadFormProps = {
  /** 登録が終わったときに、返ってきた対局の ID を受け取る */
  onUploaded: (gameId: string) => void;
};

export function UploadForm({ onUploaded }: UploadFormProps) {
  const [kifFile, setKifFile] = useState<File | null>(null);
  const [mySide, setMySide] = useState<Side>("black");
  const [error, setError] = useState<string | null>(null);
  const [inputMode, setInputMode] = useState<"paste" | "file">("paste");
  const [saving, setSaving] = useState(false);
  const [textInputValue, setTextInputValue] = useState("");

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
          onChange={(e) => {
            const text = e.currentTarget.value;
            setTextInputValue(text);
          }}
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
      <Button
        loading={saving}
        disabled={
          (inputMode === "file" && kifFile === null) ||
          (inputMode === "paste" && textInputValue.trim() === "")
        }
        onClick={async () => {
          setSaving(true);
          try {
            setError(null);
            let kif: string;
            if (inputMode === "paste") {
              kif = textInputValue;
            } else {
              if (kifFile === null) return;
              kif = decodeKif(await kifFile.arrayBuffer());
            }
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
            setKifFile(null);
            setTextInputValue("");
            notifications.show({
              title: "登録しました",
              message: (
                <Button
                  size="xs"
                  variant="light"
                  onClick={() => openGame(gameId)}
                >
                  対局へ移動
                </Button>
              ),
              autoClose: 5000,
            });
          } finally {
            setSaving(false);
          }
        }}
      >
        登録
      </Button>
    </Stack>
  );
}
