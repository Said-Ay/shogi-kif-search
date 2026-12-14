// Copyright (C) 2026 Said-Ay
// SPDX-License-Identifier: GPL-3.0-only

/**対局と手数を表す URL のクエリを作る（?game=<game_id>&move=<手数>）。*/
export function gameUrl(gameId: string, moveNumber = 0): string {
  const params = new URLSearchParams({ game: gameId });
  if (moveNumber > 0) {
    params.set("move", String(moveNumber));
  }
  return `?${params}`;
}

/** 対局のその手数の URL に移る。ページが読み込み直され、再生の画面になる */
export function openGame(gameId: string, moveNumber = 0): void {
  window.location.search = gameUrl(gameId, moveNumber);
}

/** 対局のその手数を、http から始まる完全な URL にする。「URL をコピー」に使う */
export function absoluteGameUrl(gameId: string, moveNumber: number): string {
  return new URL(gameUrl(gameId, moveNumber), window.location.href).toString();
}

/**今の履歴の URL を、今見ている手数に書き換える。履歴は増やさない。*/
export function rememberMove(gameId: string, moveNumber: number): void {
  window.history.replaceState(null, "", gameUrl(gameId, moveNumber));
}

/** 登録と一覧の画面（`?game=` なしの URL）に移る。履歴が増えるので、「進む」で元の対局に戻れる */
export function openHome(): void {
  window.location.assign(window.location.pathname);
}
