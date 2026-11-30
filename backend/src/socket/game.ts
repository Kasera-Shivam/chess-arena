import type { Socket } from "socket.io";
import { io } from "../server";
import { rooms } from "../store";
import {
  checkGameOver,
  finishRoom,
  getRoomState,
  scheduleTimeout,
  startRematch,
} from "../services/roomService";
import type { Color, Room } from "../types";

function getPlayerColor(room: Room, playerId: string): Color | null {
  if (room.whitePlayerId === playerId) return "w";
  if (room.blackPlayerId === playerId) return "b";
  return null;
}

export function registerGameHandlers(socket: Socket) {
  // ------------------------------------------
  // D. MAKE MOVE
  // ------------------------------------------
  socket.on(
    "make_move",
    ({
      roomId,
      playerId,
      from,
      to,
      promotion,
    }: {
      roomId: string;
      playerId: string;
      from: string;
      to: string;
      promotion?: string;
    }) => {
      const room = rooms[roomId];
      if (!room || room.status !== "playing") return;

      const currentTurn = room.game.turn();
      if (getPlayerColor(room, playerId) !== currentTurn) {
        socket.emit("board_updated", getRoomState(room));
        return;
      }

      try {
        const move = room.game.move({
          from,
          to,
          promotion: promotion || "q",
        });

        if (!move) {
          socket.emit("board_updated", getRoomState(room));
          return;
        }

        const now = Date.now();
        if (room.clock.lastMoveAt) {
          const elapsed = now - room.clock.lastMoveAt;
          if (currentTurn === "w") {
            room.clock.whiteTime = Math.max(0, room.clock.whiteTime - elapsed);
          } else {
            room.clock.blackTime = Math.max(0, room.clock.blackTime - elapsed);
          }
        }
        room.clock.lastMoveAt = now;

        // A pending draw offer expires once a move is played
        room.drawOfferedBy = undefined;

        if (checkGameOver(room)) {
          io.to(roomId).emit("game_over", getRoomState(room));
        } else {
          scheduleTimeout(room);
          io.to(roomId).emit("board_updated", getRoomState(room));
        }
      } catch {
        socket.emit("board_updated", getRoomState(room));
      }
    },
  );

  // ------------------------------------------
  // E. RESIGN
  // ------------------------------------------
  socket.on(
    "resign_game",
    ({ roomId, playerId }: { roomId: string; playerId: string }) => {
      const room = rooms[roomId];
      if (!room || room.status !== "playing") return;

      const color = getPlayerColor(room, playerId);
      if (!color) return;

      finishRoom(room, color === "w" ? "b" : "w", "Resignation");
      io.to(roomId).emit("game_over", getRoomState(room));
    },
  );

  // ------------------------------------------
  // F. DRAW OFFER / ACCEPT / DECLINE
  // ------------------------------------------
  socket.on(
    "offer_draw",
    ({ roomId, playerId }: { roomId: string; playerId: string }) => {
      const room = rooms[roomId];
      if (!room || room.status !== "playing") return;

      const color = getPlayerColor(room, playerId);
      if (!color) return;

      // Opponent already offered a draw -> accept it right away
      if (room.drawOfferedBy && room.drawOfferedBy !== color) {
        finishRoom(room, "draw", "Draw Agreed");
        io.to(roomId).emit("game_over", getRoomState(room));
        return;
      }

      room.drawOfferedBy = color;
      io.to(roomId).emit("draw_update", { drawOfferedBy: color });
    },
  );

  socket.on(
    "respond_draw",
    ({
      roomId,
      playerId,
      accept,
    }: {
      roomId: string;
      playerId: string;
      accept: boolean;
    }) => {
      const room = rooms[roomId];
      if (!room || room.status !== "playing") return;

      const color = getPlayerColor(room, playerId);
      // Only the player who received the offer can respond
      if (!color || !room.drawOfferedBy || room.drawOfferedBy === color) return;

      if (accept) {
        finishRoom(room, "draw", "Draw Agreed");
        io.to(roomId).emit("game_over", getRoomState(room));
        return;
      }

      const offererSocketId =
        room.drawOfferedBy === "w" ? room.whiteSocketId : room.blackSocketId;
      room.drawOfferedBy = undefined;

      io.to(roomId).emit("draw_update", { drawOfferedBy: null });
      if (offererSocketId) io.to(offererSocketId).emit("draw_declined");
    },
  );

  // ------------------------------------------
  // G. REMATCH (after a game is finished)
  // ------------------------------------------
  socket.on(
    "request_rematch",
    ({ roomId, playerId }: { roomId: string; playerId: string }) => {
      const room = rooms[roomId];
      if (!room || room.status !== "finished") return;

      const color = getPlayerColor(room, playerId);
      if (!color) return;

      const opponentSocketId =
        color === "w" ? room.blackSocketId : room.whiteSocketId;
      if (!opponentSocketId) {
        socket.emit("rematch_unavailable");
        return;
      }

      if (!room.rematchBy.includes(color)) room.rematchBy.push(color);

      if (room.rematchBy.length === 2) {
        startRematch(room);
        return;
      }

      io.to(roomId).emit("rematch_update", { rematchBy: room.rematchBy });
    },
  );

  // ------------------------------------------
  // H. LEAVE ROOM (back to lobby / new match)
  // ------------------------------------------
  socket.on(
    "leave_room",
    ({ roomId, playerId }: { roomId: string; playerId: string }) => {
      const room = rooms[roomId];
      if (!room) return;

      const color = getPlayerColor(room, playerId);

      // Players cannot leave a game that is still being played
      if (color && room.status !== "finished") return;

      socket.leave(roomId);
      if (!color) return;

      if (color === "w") room.whiteSocketId = undefined;
      else room.blackSocketId = undefined;

      room.rematchBy = [];
      io.to(roomId).emit("rematch_update", { rematchBy: [] });
      io.to(roomId).emit("opponent_left");
    },
  );
}
