// Copyright (C) 2026 Said-Ay
// SPDX-License-Identifier: GPL-3.0-only

import { describe, expect, test } from "vitest";
import { stripPersonalInfo } from "./stripPersonalInfo";

const KIF = [
  "# ---- テスト用の棋譜 ----",
  "開始日時：2026/01/01 10:00:00",
  "棋戦：架空の大会",
  "手合割：平手",
  "先手：架空の先手",
  "後手：架空の後手",
  "先手段級：初段",
  "*対局前のコメント",
  "手数----指手---------消費時間--",
  "   1 ７六歩(77)        ( 0:05/00:00:05)",
  "*1手目のコメント",
  "   2 ３四歩(33)        ( 0:08/00:00:08)+",
  "&しおり",
  "   3 投了        ( 0:01/00:00:06)",
  "まで2手で後手の勝ち",
  "",
  "変化：2手",
  "   2 ８四歩(83)        ( 0:01/00:00:01)",
  "*変化のコメント",
].join("\n");

const EXPECTED = [
  "手合割：平手",
  "   1 ７六歩(77)        ( 0:05/00:00:05)",
  "   2 ３四歩(33)        ( 0:08/00:00:08)+",
  "   3 投了        ( 0:01/00:00:06)",
].join("\n");

describe("stripPersonalInfo", () => {
  test("手合割と指し手の行だけが、そのまま残る", () => {
    expect(stripPersonalInfo(KIF)).toBe(EXPECTED);
  });

  test("対局者名・日時・コメントが残らない", () => {
    const result = stripPersonalInfo(KIF);
    for (const word of ["架空の", "2026/01/01", "コメント", "しおり"]) {
      expect(result).not.toContain(word);
    }
  });

  test("改行が CRLF でも同じ結果になる", () => {
    expect(stripPersonalInfo(KIF.replaceAll("\n", "\r\n"))).toBe(EXPECTED);
  });

  test("盤面図のような知らない行があるとエラーになる", () => {
    const kif = "手合割：平手\n|v香v桂v銀v金v玉v金v銀v桂v香|一\n";
    expect(() => stripPersonalInfo(kif)).toThrow("2行目");
  });
});
