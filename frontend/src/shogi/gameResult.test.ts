// Copyright (C) 2026 Said-Ay
// SPDX-License-Identifier: GPL-3.0-only

import { expect, test } from "vitest";
import { myResultLabel } from "./gameResult";

test("盤上の結果と自分の先後から、勝ち・負けを出す", () => {
  expect(myResultLabel("black_win", "black")).toBe("勝ち");
  expect(myResultLabel("black_win", "white")).toBe("負け");
  expect(myResultLabel("white_win", "white")).toBe("勝ち");
  expect(myResultLabel("white_win", "black")).toBe("負け");
});

test("引き分けと不明は、先後によらない", () => {
  expect(myResultLabel("draw", "black")).toBe("引き分け");
  expect(myResultLabel("unknown", "white")).toBe("不明");
});
