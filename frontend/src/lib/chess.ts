import { Chess, type Square } from "chess.js";
import type { Color } from "@/types/chess";

export const INITIAL_TIME_MS = 10 * 60 * 1000;
export const LOW_TIME_MS = 10 * 1000;

export const TIME_CONTROLS = [
  { minutes: 5, label: "Blitz" },
  { minutes: 10, label: "Rapid" },
  { minutes: 30, label: "Classical" },
] as const;

export const DEFAULT_TIME_CONTROL = 10;

export function getTimeControlLabel(minutes: number) {
  return TIME_CONTROLS.find((t) => t.minutes === minutes)?.label ?? "";
}
/** Seconds before returning to the lobby automatically after a game ends */
export const AUTO_LOBBY_SECONDS = 10;

const PIECE_VALUES: Record<string, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
};

export const PIECE_SYMBOLS: Record<Color, Record<string, string>> = {
  w: { p: "♙", n: "♘", b: "♗", r: "♖", q: "♕" },
  b: { p: "♟\uFE0E", n: "♞", b: "♝", r: "♜", q: "♛" },
};

/** Browser-wide persistent player token (stays the same after closing the tab) */
export function getPlayerId(): string {
  let id = localStorage.getItem("chess_player_id");
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem("chess_player_id", id);
  }
  return id;
}

export function formatTime(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function getCapturedData(fen: string) {
  const boardPart = fen.split(" ")[0] ?? "";

  const initialCounts: Record<string, number> = {
    p: 8,
    n: 2,
    b: 2,
    r: 2,
    q: 1,
  };
  const currentWhite: Record<string, number> = { p: 0, n: 0, b: 0, r: 0, q: 0 };
  const currentBlack: Record<string, number> = { p: 0, n: 0, b: 0, r: 0, q: 0 };

  for (const char of boardPart) {
    const lower = char.toLowerCase();
    if (lower in initialCounts) {
      if (char === char.toUpperCase()) currentWhite[lower]++;
      else currentBlack[lower]++;
    }
  }

  const whiteCaptured: string[] = [];
  const blackCaptured: string[] = [];
  let whiteScore = 0;
  let blackScore = 0;

  for (const piece of ["p", "n", "b", "r", "q"]) {
    const missingBlack = Math.max(
      0,
      initialCounts[piece]! - currentBlack[piece]!,
    );
    for (let i = 0; i < missingBlack; i++) {
      whiteCaptured.push(piece);
      whiteScore += PIECE_VALUES[piece] || 0;
    }

    const missingWhite = Math.max(
      0,
      initialCounts[piece]! - currentWhite[piece]!,
    );
    for (let i = 0; i < missingWhite; i++) {
      blackCaptured.push(piece);
      blackScore += PIECE_VALUES[piece] || 0;
    }
  }

  return {
    whiteCaptured,
    blackCaptured,
    whiteAdvantage: whiteScore > blackScore ? whiteScore - blackScore : 0,
    blackAdvantage: blackScore > whiteScore ? blackScore - whiteScore : 0,
  };
}

/** Square of the king of the side to move if it is in check, otherwise null. */
export function getCheckSquare(fen: string): Square | null {
  try {
    const chess = new Chess(fen);
    if (!chess.inCheck()) return null;
    const turn = chess.turn();
    for (const row of chess.board()) {
      for (const cell of row) {
        if (cell && cell.type === "k" && cell.color === turn) {
          return cell.square;
        }
      }
    }
  } catch {
    // invalid FEN -> highlight nothing
  }
  return null;
}

// ------------------------------------------
// Square highlight styles
// ------------------------------------------

export const SELECTED_SQUARE_STYLE = { background: "rgba(255, 255, 0, 0.35)" };
export const LAST_MOVE_STYLE = { background: "rgba(255, 213, 0, 0.4)" };

/** Red glow when the king is in check */
export const CHECK_SQUARE_STYLE = {
  background:
    "radial-gradient(circle, rgb(255,0,0) 0%, rgb(231,0,0) 25%, rgba(169,0,0,0) 89%, rgba(158,0,0,0) 100%)",
};

export const MOVE_DOT_STYLE = {
  background:
    "radial-gradient(circle, rgba(0,0,0,.2) 22%, transparent 25%)",
};

export const CAPTURE_RING_STYLE = {
  background:
    "radial-gradient(circle, transparent 58%, rgba(0,0,0,.22) 60%)",
};
