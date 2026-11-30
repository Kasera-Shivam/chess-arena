import { Chess } from "chess.js";
import { io } from "../server";
import { rooms } from "../store";
import { FINISHED_ROOM_TTL_MS, WAITING_ROOM_TTL_MS } from "../config";
import type { Room } from "../types";

export function createNewRoom(roomId: string, timeControl: number): Room {
  const initialTimeMs = timeControl * 60 * 1000;
  const room: Room = {
    id: roomId,
    game: new Chess(),
    timeControl,
    initialTimeMs,
    clock: {
      whiteTime: initialTimeMs,
      blackTime: initialTimeMs,
      lastMoveAt: null,
    },
    disconnectTimers: {},
    status: "waiting",
    rematchBy: [],
  };

  room.cleanupHandle = setTimeout(() => {
    const existing = rooms[roomId];
    if (existing && existing.status === "waiting") {
      clearAllRoomTimers(existing);
      delete rooms[roomId];
    }
  }, WAITING_ROOM_TTL_MS);

  return room;
}

export function clearAllRoomTimers(room: Room) {
  if (room.clock.timeoutHandle) {
    clearTimeout(room.clock.timeoutHandle);
    room.clock.timeoutHandle = undefined;
  }
  if (room.disconnectTimers.white) {
    clearTimeout(room.disconnectTimers.white);
    room.disconnectTimers.white = undefined;
  }
  if (room.disconnectTimers.black) {
    clearTimeout(room.disconnectTimers.black);
    room.disconnectTimers.black = undefined;
  }
}

export function scheduleRoomCleanup(room: Room) {
  if (room.cleanupHandle) clearTimeout(room.cleanupHandle);
  room.cleanupHandle = setTimeout(() => {
    const existing = rooms[room.id];
    if (existing) {
      clearAllRoomTimers(existing);
      delete rooms[room.id];
      console.log(`🧹 Cleaned up finished room: ${room.id}`);
    }
  }, FINISHED_ROOM_TTL_MS);
}

/** Shared logic when a game ends: status, timers, cleanup. */
export function finishRoom(
  room: Room,
  winner: Room["winner"],
  endReason: string,
) {
  room.status = "finished";
  room.winner = winner;
  room.endReason = endReason;
  room.drawOfferedBy = undefined;
  room.rematchBy = [];
  clearAllRoomTimers(room);
  scheduleRoomCleanup(room);
}

export function getRoomState(room: Room) {
  let whiteTime = room.clock.whiteTime;
  let blackTime = room.clock.blackTime;

  if (room.status === "playing" && room.clock.lastMoveAt) {
    const elapsed = Date.now() - room.clock.lastMoveAt;
    if (room.game.turn() === "w") {
      whiteTime = Math.max(0, whiteTime - elapsed);
    } else {
      blackTime = Math.max(0, blackTime - elapsed);
    }
  }

  const history = room.game.history({ verbose: true });
  const last = history[history.length - 1];

  return {
    roomId: room.id,
    timeControl: room.timeControl,
    fen: room.game.fen(),
    turn: room.game.turn(),
    moveCount: history.length,
    // Used by the client for sounds, last-move highlight and the move list
    history: history.map((m) => m.san),
    lastMove: last ? { from: last.from, to: last.to, san: last.san } : null,
    inCheck: room.game.inCheck(),
    status: room.status,
    whiteTime,
    blackTime,
    winner: room.winner,
    endReason: room.endReason,
    drawOfferedBy: room.drawOfferedBy ?? null,
    rematchBy: room.rematchBy,
    playersConnected: {
      white: Boolean(room.whiteSocketId),
      black: Boolean(room.blackSocketId),
    },
  };
}

export function scheduleTimeout(room: Room) {
  if (room.clock.timeoutHandle) clearTimeout(room.clock.timeoutHandle);
  if (room.status !== "playing") return;

  const currentTurn = room.game.turn();
  const remainingTime = Math.max(
    0,
    currentTurn === "w" ? room.clock.whiteTime : room.clock.blackTime,
  );

  room.clock.timeoutHandle = setTimeout(() => {
    if (room.status !== "playing") return;

    if (currentTurn === "w") room.clock.whiteTime = 0;
    else room.clock.blackTime = 0;

    finishRoom(room, currentTurn === "w" ? "b" : "w", "Time Out");
    io.to(room.id).emit("game_over", getRoomState(room));
  }, remainingTime);
}

/** Checks whether the game is over after a move. */
export function checkGameOver(room: Room): boolean {
  const game = room.game;
  if (!game.isGameOver()) return false;

  if (game.isCheckmate()) {
    finishRoom(room, game.turn() === "w" ? "b" : "w", "Checkmate");
  } else if (game.isStalemate()) {
    finishRoom(room, "draw", "Stalemate");
  } else if (game.isThreefoldRepetition()) {
    finishRoom(room, "draw", "Threefold Repetition");
  } else if (game.isInsufficientMaterial()) {
    finishRoom(room, "draw", "Insufficient Material");
  } else if (game.isDrawByFiftyMoves()) {
    finishRoom(room, "draw", "50-Move Rule");
  } else {
    finishRoom(room, "draw", "Draw");
  }

  return true;
}

/**
 * Starts a fresh game in the same room with colors swapped.
 * Each player gets their own "rematch_started" event with their new color.
 */
export function startRematch(room: Room) {
  [room.whitePlayerId, room.blackPlayerId] = [
    room.blackPlayerId,
    room.whitePlayerId,
  ];
  [room.whiteSocketId, room.blackSocketId] = [
    room.blackSocketId,
    room.whiteSocketId,
  ];

  room.game = new Chess();
  room.clock = {
    whiteTime: room.initialTimeMs,
    blackTime: room.initialTimeMs,
    lastMoveAt: Date.now(),
  };
  room.status = "playing";
  room.winner = undefined;
  room.endReason = undefined;
  room.drawOfferedBy = undefined;
  room.rematchBy = [];

  if (room.cleanupHandle) {
    clearTimeout(room.cleanupHandle);
    room.cleanupHandle = undefined;
  }

  scheduleTimeout(room);

  const state = getRoomState(room);
  const players: string[] = [];

  if (room.whiteSocketId) {
    players.push(room.whiteSocketId);
    io.to(room.whiteSocketId).emit("rematch_started", { color: "w", state });
  }
  if (room.blackSocketId) {
    players.push(room.blackSocketId);
    io.to(room.blackSocketId).emit("rematch_started", { color: "b", state });
  }

  // Spectators in the room just reset their view
  io.to(room.id)
    .except(players)
    .emit("rematch_started", { color: "spectator", state });
}
