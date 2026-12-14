// Copyright (C) 2026 Said-Ay
// SPDX-License-Identifier: GPL-3.0-only

/** URL を ?game=<game_id> に変える。ページが読み込み直され、再生の画面になる */
export function openGame(gameId: string) {
  window.location.search = `?game=${encodeURIComponent(gameId)}`;
}
