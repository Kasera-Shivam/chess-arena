export type Color = "w" | "b";
export type PlayerColor = Color | "spectator";
export type GameStatus = "waiting" | "playing" | "finished";

export interface LastMove {
  from: string;
  to: string;
  san: string;
}

export interface RoomState {
  roomId: string;
  timeControl?: number;
  fen: string;
  turn: Color;
  moveCount: number;
  history?: string[];
  lastMove?: LastMove | null;
  inCheck?: boolean;
  status: GameStatus;
  whiteTime: number;
  blackTime: number;
  winner?: Color | "draw";
  endReason?: string;
  drawOfferedBy?: Color | null;
  rematchBy?: Color[];
  playersConnected?: {
    white: boolean;
    black: boolean;
  };
}
