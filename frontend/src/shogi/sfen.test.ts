// Copyright (C) 2026 Said-Ay
// SPDX-License-Identifier: GPL-3.0-only

import { describe, expect, test } from "vitest";
import { parseSfen } from "./sfen";

describe("parseSfen", () => {
  test("平手のSFENを読める", () => {
    const position = parseSfen(
      "lnsgkgsnl/1r5b1/ppppppppp/9/9/9/PPPPPPPPP/1B5R1/LNSGKGSNL b -",
    );
    expect(position.board[0][0]).toEqual({
      kind: "L",
      side: "white",
      promoted: false,
    }); // ９一は後手の香
    expect(position.board[8][4]).toEqual({
      kind: "K",
      side: "black",
      promoted: false,
    }); // ５九は先手の玉
    expect(position.turn).toBe("black");
  });

  test("成り駒と、枚数が2桁の持ち駒を読める", () => {
    const position = parseSfen("4k4/9/9/9/4+R4/9/9/9/4K4 w RB2Prb18p");
    expect(position.board[4][4]).toEqual({
      kind: "R",
      side: "black",
      promoted: true,
    }); // ５五は先手の竜
    expect(position.turn).toBe("white");
    expect(position.hands.black).toEqual({
      R: 1,
      B: 1,
      G: 0,
      S: 0,
      N: 0,
      L: 0,
      P: 2,
    });
    expect(position.hands.white).toEqual({
      R: 1,
      B: 1,
      G: 0,
      S: 0,
      N: 0,
      L: 0,
      P: 18,
    });
  });

  test("手番が b でも w でもないSFENはエラーになる", () => {
    expect(() => parseSfen("9/9/9/9/9/9/9/9/9 x -")).toThrow(
      "手番は b か w です。turn: x",
    );
  });
});
