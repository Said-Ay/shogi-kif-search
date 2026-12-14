// Copyright (C) 2026 Said-Ay
// SPDX-License-Identifier: GPL-3.0-only

import type { Side } from "./shogi/sfen";

/** GET /api/games/{game_id}/moves の応答の1手 */
export type MoveResponse = {
  move_number: number;
  move: string;
  time_seconds: number | null;
  position_hash: string;
  /** その手を指した直後の局面の SFEN。手数を除く */
  sfen: string;
};

type GameMovesResponse = {
  game_id: string;
  moves: MoveResponse[];
};

type GameCreateResponse = {
  game_id: string;
};

/** API が成功以外の HTTP ステータスを返したときのエラー */
export class ApiError extends Error {
  status: number;

  constructor(status: number) {
    super(`API がエラーを返しました（${status}）`);
    this.name = "ApiError";
    this.status = status;
  }
}

/** リクエストを送り、成功なら応答の JSON を返す。成功以外なら ApiError を投げる */
async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  if (!response.ok) {
    throw new ApiError(response.status);
  }
  return (await response.json()) as T;
}

/** 棋譜を登録し、対局の ID を返す（POST /api/games）。KIF として読めなければ 400 */
export async function createGame(kif: string, mySide: Side): Promise<string> {
  const data = await requestJson<GameCreateResponse>("/api/games", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ kif, my_side: mySide }),
  });
  return data.game_id;
}

/** 対局の全手を1手目から順に返す（GET /api/games/{game_id}/moves）。ない対局なら 404 */
export async function fetchGameMoves(gameId: string): Promise<MoveResponse[]> {
  const data = await requestJson<GameMovesResponse>(
    `/api/games/${encodeURIComponent(gameId)}/moves`,
  );
  return data.moves;
}
