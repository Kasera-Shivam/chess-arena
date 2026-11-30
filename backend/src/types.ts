import type { Chess } from "chess.js";
import type { Socket } from "socket.io";

export type Color = "w" | "b";
export type RoomStatus = "waiting" | "playing" | "finished";

export interface Room {
  id: string;
  game: Chess;
  /** Time control in minutes per side */
  timeControl: number;
  /** Initial clock time per side in milliseconds */
  initialTimeMs: number;
  whitePlayerId?: string;
  blackPlayerId?: string;
  whiteSocketId?: string;
  blackSocketId?: string;
  clock: {
    whiteTime: number;
    blackTime: number;
    lastMoveAt: number | null;
    timeoutHandle?: ReturnType<typeof setTimeout>;
  };
  disconnectTimers: {
    white?: ReturnType<typeof setTimeout>;
    black?: ReturnType<typeof setTimeout>;
  };
  cleanupHandle?: ReturnType<typeof setTimeout>;
  status: RoomStatus;
  winner?: Color | "draw";
  endReason?: string;
  drawOfferedBy?: Color;
  /** Colors of players who asked for a rematch after the game ended */
  rematchBy: Color[];
}

export interface WaitingPlayer {
  socket: Socket;
  playerId: string;
}
