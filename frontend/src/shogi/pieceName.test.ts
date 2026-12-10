// Copyright (C) 2026 Said-Ay
// SPDX-License-Identifier: GPL-3.0-only

import { describe, expect, test } from "vitest";
import { pieceName } from "./pieceName";

describe("pieceName", () => {
  test("王と玉を区別する", () => {
    expect(pieceName({ kind: "K", side: "black", promoted: false })).toBe("王");
    expect(pieceName({ kind: "K", side: "white", promoted: false })).toBe("玉");
  });
  test("成り駒の名前を返す", () => {
    expect(pieceName({ kind: "R", side: "black", promoted: true })).toBe("龍");
    expect(pieceName({ kind: "B", side: "white", promoted: true })).toBe("馬");
    expect(pieceName({ kind: "P", side: "black", promoted: true })).toBe("と");
  });
  test("成れない駒はエラーとなる", () => {
    expect(() =>
      pieceName({ kind: "G", side: "white", promoted: true }),
    ).toThrow("Unknown promoted piece type: G");
  });
});
