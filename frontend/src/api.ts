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

/** 盤上の結果。勝ち・負けは my_side と組み合わせて表示側で出す */
export type GameResult = "black_win" | "white_win" | "draw" | "unknown";

/** GET /api/games の一覧の1局分。GET /api/games/{game_id} も同じ形 */
export type GameSummary = {
  game_id: string;
  /** 棋譜を登録した日時（ISO 8601） */
  created_at: string;
  my_side: Side;
  result: GameResult;
  move_count: number;
};

/** GET /api/games の応答 */
export type GameList = {
  /** 区切る前の対局の数 */
  total: number;
  games: GameSummary[];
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

/** 棋譜の一覧を新しい順に区切って返す（GET /api/games） */
export async function fetchGames(
  limit: number,
  offset: number,
): Promise<GameList> {
  const params = new URLSearchParams({
    limit: String(limit),
    offset: String(offset),
  });
  return requestJson<GameList>(`/api/games?${params}`);
}

/** GET /api/positions/{position_hash}/games の結果ごとの対局の数 */
export type PositionSummary = {
  /** その局面が現れた対局の数*/
  games: number;
  black_win: number;
  white_win: number;
  draw: number;
  unknown: number;
};

/** その局面が現れた1手分 */
export type Occurrence = {
  game_id: string;
  /** その局面になった手数 */
  move_number: number;
  /** 棋譜を登録した日時（ISO 8601） */
  created_at: string;
  my_side: Side;
  result: GameResult;
};

/** GET /api/positions/{position_hash}/games の応答 */
export type PositionSearchResult = {
  position_hash: string;
  /** 区切る前の、その局面が現れた手の数 */
  total: number;
  summary: PositionSummary;
  occurrences: Occurrence[];
};

/** その局面が現れた対局と手数を新しい順に区切って返す（GET /api/positions/{position_hash}/games） */
export async function searchPosition(
  positionHash: string,
  limit: number,
  offset: number,
): Promise<PositionSearchResult> {
  const params = new URLSearchParams({
    limit: String(limit),
    offset: String(offset),
  });
  return requestJson<PositionSearchResult>(
    `/api/positions/${encodeURIComponent(positionHash)}/games?${params}`,
  );
}
