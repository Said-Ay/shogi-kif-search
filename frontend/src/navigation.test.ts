// Copyright (C) 2026 Said-Ay
// SPDX-License-Identifier: GPL-3.0-only

import { expect, test } from "vitest";
import { gameUrl } from "./navigation";

test("0手目なら move を省き、それ以外は手数を入れる", () => {
  expect(gameUrl("abc")).toBe("?game=abc");
  expect(gameUrl("abc", 0)).toBe("?game=abc");
  expect(gameUrl("abc", 35)).toBe("?game=abc&move=35");
});
