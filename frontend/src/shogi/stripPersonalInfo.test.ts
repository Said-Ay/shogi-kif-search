// Copyright (C) 2026 Said-Ay
// SPDX-License-Identifier: GPL-3.0-only

import { describe, expect, test } from "vitest";
import { stripPersonalInfo } from "./stripPersonalInfo";

const KIF = [
  "手合割：平手",
  "# ---- テスト用の棋譜 ----",
  "開始日時：2026/01/01 10:00:00",
  "棋戦：架空の大会",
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
  test.each(["\n", "\r\n", "\r"])(
    "改行が %j でも手合割と指し手だけを残す",
    (eol) => {
      // 先頭が手合割のファイルでも、続く対局者名やコメントを送らない
      expect(stripPersonalInfo(KIF.replaceAll("\n", eol))).toBe(EXPECTED);
    },
  );

  test("同・成り・成駒・打ちと終局の行を残す", () => {
    const input =
      "1 ７七角成(22)\n2 同　銀(68)\n3 同成銀(78)\n4 ５五角打+\n5 反則勝ち";
    expect(stripPersonalInfo(input)).toBe(input);
  });

  test.each([
    "|v香v桂v銀v金v玉v金v銀v桂v香|一",
    "1 架空のメモ",
    "1 ７六歩(77) 先手：架空の先手",
    "1 投了 (架空のコメント)",
    "手合割：平手 架空のメモ",
  ])("判別できない行は送信前に止める（%s）", (line) => {
    expect(() => stripPersonalInfo("手合割：平手\n" + line)).toThrow("2行目");
  });
});
