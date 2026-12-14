// Copyright (C) 2026 Said-Ay
// SPDX-License-Identifier: GPL-3.0-only

export function decodeKif(bytes: ArrayBuffer): string {
  try {
    const decoder = new TextDecoder("UTF-8", { fatal: true });
    return decoder.decode(bytes);
  } catch {
    const decoder = new TextDecoder("Shift_JIS");
    return decoder.decode(bytes);
  }
}
