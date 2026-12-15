// Copyright (C) 2026 Said-Ay
// SPDX-License-Identifier: GPL-3.0-only

export type PieceKind = "P" | "L" | "N" | "S" | "G" | "B" | "R" | "K";

export type Side = "black" | "white";

export type Piece = {
  kind: PieceKind;
  side: Side;
  promoted: boolean;
};

export type HandKind = Exclude<PieceKind, "K">;

export type Hands = Record<Side, Record<HandKind, number>>;

export type Board = (Piece | null)[][];

export type Position = {
  board: Board;
  turn: Side;
  hands: Hands;
};

export const BOARD_SIZE = 9;

const PIECE_KINDS: readonly string[] = ["P", "L", "N", "S", "G", "B", "R", "K"];

function isPieceKind(letter: string): letter is PieceKind {
  return PIECE_KINDS.includes(letter);
}

function isHandKind(letter: string): letter is HandKind {
  return isPieceKind(letter) && letter !== "K";
}

/** 大文字なら先手、小文字なら後手 */
function sideOf(letter: string): Side {
  return letter === letter.toUpperCase() ? "black" : "white";
}

export function parseSfen(sfen: string): Position {
  const parts = sfen.split(" ");
  if (parts.length !== 3) {
    throw new Error(
      `SFEN は盤面・手番・持ち駒の3つを空白でつなぎます。sfen: ${sfen}`,
    );
  }
  const [boardText, turnText, handsText] = parts;
  return {
    board: parseBoard(boardText),
    turn: parseTurn(turnText),
    hands: parseHands(handsText),
  };
}

/** 盤面は`/` で区切った9つの段を、一段目から順に読む */
function parseBoard(text: string): Board {
  const rows = text.split("/");
  if (rows.length !== BOARD_SIZE) {
    throw new Error(`盤面は${BOARD_SIZE}段です。board: ${text}`);
  }
  return rows.map(parseRow);
}

/** 1つの段。９筋から１筋の順に、数字は空きマスの数、`+` は次の駒が成っていることを表す */
function parseRow(text: string): (Piece | null)[] {
  const row: (Piece | null)[] = [];
  let promoted = false;
  for (const letter of text) {
    if (letter === "+") {
      promoted = true;
      continue;
    }
    if (/^[1-9]$/.test(letter)) {
      if (promoted) {
        throw new Error(`「+」の後に駒がありません。row: ${text}`);
      }
      row.push(...Array<null>(Number(letter)).fill(null));
      continue;
    }
    const kind = letter.toUpperCase();
    if (!isPieceKind(kind)) {
      throw new Error(`駒の文字として読めません。letter: ${letter}`);
    }
    row.push({ kind, side: sideOf(letter), promoted });
    promoted = false;
  }
  if (promoted) {
    throw new Error(`「+」の後に駒がありません。row: ${text}`);
  }
  if (row.length !== BOARD_SIZE) {
    throw new Error(`1つの段は${BOARD_SIZE}マスです。row: ${text}`);
  }
  return row;
}

function parseTurn(text: string): Side {
  if (text === "b") {
    return "black";
  }
  if (text === "w") {
    return "white";
  }
  throw new Error(`手番は b か w です。turn: ${text}`);
}

function emptyHand(): Record<HandKind, number> {
  return { R: 0, B: 0, G: 0, S: 0, N: 0, L: 0, P: 0 };
}

/** 持ち駒の部分。`-` なら持ち駒なし。駒の前の数字は枚数で、2桁（歩の18枚など）もある */
function parseHands(text: string): Hands {
  const hands: Hands = { black: emptyHand(), white: emptyHand() };
  if (text === "-") {
    return hands;
  }
  let countText = "";
  for (const letter of text) {
    if (/^[0-9]$/.test(letter)) {
      countText += letter;
      continue;
    }
    const kind = letter.toUpperCase();
    if (!isHandKind(kind)) {
      throw new Error(`持ち駒の文字として読めません。letter: ${letter}`);
    }
    hands[sideOf(letter)][kind] += countText === "" ? 1 : Number(countText);
    countText = "";
  }
  if (countText !== "") {
    throw new Error(`枚数の後に駒がありません。hands: ${text}`);
  }
  return hands;
}
