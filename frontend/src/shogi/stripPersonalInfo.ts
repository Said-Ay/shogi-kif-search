// Copyright (C) 2026 Said-Ay
// SPDX-License-Identifier: GPL-3.0-only

// 手数の後ろに自由文が混じらないように、消費時間と変化の印まで行全体を確かめる。
const MOVE_LINE =
  /^\d+ +([^ \t+]+)(?:[ \t]+\([ \t]*\d+:\d{2}\/\d+:\d{2}:\d{2}\))?\+?$/;
const NORMAL_MOVE =
  /^(?:[１-９][一二三四五六七八九]|同\u3000?)(?:成[銀桂香]|[歩香桂銀金角飛玉王と全圭杏馬龍竜])成?\([1-9]{2}\)$/;
const DROP_MOVE = /^[１-９][一二三四五六七八九][歩香桂銀金角飛]打$/;
const END_WORD =
  /^(?:中断|投了|持将棋|千日手|切れ負け|反則勝ち|反則負け|入玉勝ち|不戦勝|不戦敗|詰み|不詰)$/;
const DROP_LINE = /^($|\*|#|&|手数----|まで)/;

function isMoveLine(line: string): boolean {
  const move = MOVE_LINE.exec(line)?.[1];
  return (
    move !== undefined &&
    (NORMAL_MOVE.test(move) || DROP_MOVE.test(move) || END_WORD.test(move))
  );
}

/** 入力した棋譜の形式を修正するために画面に表示するエラー。 */
export class KifFormatError extends Error {}

/**
 * KIF の文字列から、残してよい行だけを残す。
 *
 * - 残す：平手の手合割、指し手、終局の行（中身はそのまま）
 * - 消す：ほかの `キー：値` の行、コメント、しおり、空行、見出し、結果の行
 * - `変化：` の行とそれより後ろは消す
 * - どれにも当てはまらない行があればエラーにする
 */
export function stripPersonalInfo(kif: string): string {
  const kept: string[] = [];
  const lines = kif.split(/\r\n?|\n/);
  for (const [index, line] of lines.entries()) {
    const trimmed = line.trim();
    if (trimmed.startsWith("変化：")) {
      break;
    } else if (
      /^手合割：[ \u3000]*平手$/.test(trimmed) ||
      isMoveLine(trimmed)
    ) {
      kept.push(line);
    } else if (
      DROP_LINE.test(trimmed) ||
      (!/^(?:手合割：|\d+\s)/.test(trimmed) && trimmed.includes("："))
    ) {
      continue;
    } else {
      throw new KifFormatError(
        `${index + 1}行目: この棋譜の形式には対応していません。`,
      );
    }
  }
  return kept.join("\n");
}
