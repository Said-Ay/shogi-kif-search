// Copyright (C) 2026 Said-Ay
// SPDX-License-Identifier: GPL-3.0-only

import { describe, expect, test } from "vitest";
import { decodeKif } from "./decodeKif";

describe("decodeKif", () => {
  test("UTF-8のKIFを読める", () => {
    const text = "▲７六歩";
    const arrayBuffer = new TextEncoder().encode(text).buffer;
    expect(decodeKif(arrayBuffer)).toBe(text);
  });
  test("Shift_JISのKIFを読める", () => {
    const arrayBuffer = new Uint8Array([129, 163, 130, 86, 152, 90, 149, 224])
      .buffer; // "▲７六歩"
    expect(decodeKif(arrayBuffer)).toBe("▲７六歩");
  });
});
