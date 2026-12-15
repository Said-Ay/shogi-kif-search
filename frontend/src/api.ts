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

/** 棋譜一覧と局面検索で共通の対局情報 */
type GameInfo = {
  game_id: string;
  /** 棋譜を登録した日時（ISO 8601） */
  created_at: string;
  my_side: Side;
  result: GameResult;
};

export type GameSummary = GameInfo & {
  move_count: number;
};

/** GET /api/games の応答 */
export type GameList = {
  /** 区切る前の対局の数 */
  total: number;
  games: GameSummary[];
};

/** GET /api/positions/{position_hash}/games の結果ごとの対局の数 */
export type PositionSummary = {
  /** その局面が現れた対局の数 */
  games: number;
  black_win: number;
  white_win: number;
  draw: number;
  unknown: number;
};

/** その局面が現れた1手分 */
export type Occurrence = GameInfo & {
  move_number: number;
};

/** GET /api/positions/{position_hash}/games の応答 */
export type PositionSearchResult = {
  position_hash: string;
  /** 区切る前の、その局面が現れた手の数 */
  total: number;
  summary: PositionSummary;
  occurrences: Occurrence[];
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

/** HTTPエラーのときだけステータスを添える。 */
export function apiErrorMessage(error: unknown, message: string): string {
  return error instanceof ApiError ? `${message}（${error.status}）` : message;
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
export async function fetchGameMoves(
  gameId: string,
  signal?: AbortSignal,
): Promise<MoveResponse[]> {
  const data = await requestJson<GameMovesResponse>(
    `/api/games/${encodeURIComponent(gameId)}/moves`,
    { signal },
  );
  return data.moves;
}

export const PAGE_SIZE = 20;

/** 画面のページ番号（1始まり）をAPIの取得範囲に変換する。 */
function fetchPage<T>(
  path: string,
  page: number,
  signal: AbortSignal,
): Promise<T> {
  const params = new URLSearchParams({
    limit: String(PAGE_SIZE),
    offset: String((page - 1) * PAGE_SIZE),
  });
  return requestJson<T>(`${path}?${params}`, { signal });
}

export function fetchGames(
  page: number,
  signal: AbortSignal,
): Promise<GameList> {
  return fetchPage("/api/games", page, signal);
}

export function searchPosition(
  positionHash: string,
  page: number,
  signal: AbortSignal,
): Promise<PositionSearchResult> {
  return fetchPage(
    `/api/positions/${encodeURIComponent(positionHash)}/games`,
    page,
    signal,
  );
}
