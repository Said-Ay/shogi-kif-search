// Copyright (C) 2026 Said-Ay
// SPDX-License-Identifier: GPL-3.0-only

const MOVE_LINE = /^\d+\s/;
const DROP_LINE = /^($|\*|#|&|手数----|まで)/;

/**
 * KIF の文字列から、残してよい行だけを残す（許可リスト）。
 *
 * - 残す：`手合割：` の行と指し手の行（中身はそのまま）
 * - 消す：ほかの `キー：値` の行、コメント、しおり、空行、見出し、結果の行
 * - `変化：` の行とそれより後ろは消す
 * - どれにも当てはまらない行があればエラーにする
 */
export function stripPersonalInfo(kif: string): string {
  const kept: string[] = [];
  const lines = kif.split(/\r?\n/);
  for (const [index, line] of lines.entries()) {
    const trimmed = line.trim();
    if (trimmed.startsWith("変化：")) {
      break;
    } else if (MOVE_LINE.test(trimmed) || trimmed.startsWith("手合割：")) {
      kept.push(line);
    } else if (DROP_LINE.test(trimmed) || trimmed.includes("：")) {
      continue;
    } else {
      throw new Error(
        `${index + 1}行目: この棋譜の形式には対応していません。${trimmed}`,
      );
    }
  }
  return kept.join("\n");
}
