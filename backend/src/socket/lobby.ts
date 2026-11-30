import crypto from "crypto";
import type { Socket } from "socket.io";
import { matchmaking, removeFromMatchmaking, rooms } from "../store";
import { parseTimeControl } from "../config";
import {
  createNewRoom,
  getRoomState,
  scheduleTimeout,
} from "../services/roomService";

function newRoomId() {
  return crypto.randomUUID().slice(0, 8);
}

export function registerLobbyHandlers(socket: Socket) {
  // ------------------------------------------
  // A. CREATE PRIVATE ROOM
  // ------------------------------------------
  socket.on(
    "create_room",
    ({ playerId, minutes }: { playerId: string; minutes?: number }) => {
    const roomId = newRoomId();
    const room = createNewRoom(roomId, parseTimeControl(minutes));

    room.whitePlayerId = playerId;
    room.whiteSocketId = socket.id;
    rooms[roomId] = room;

    socket.join(roomId);
    socket.emit("room_created", {
      roomId,
      color: "w",
      state: getRoomState(room),
    });
  },
  );

  // ------------------------------------------
  // B. JOIN ROOM (invite link or reconnect)
  // ------------------------------------------
  socket.on(
    "join_room",
    ({ roomId, playerId }: { roomId: string; playerId: string }) => {
      const room = rooms[roomId];

      if (!room) {
        socket.emit("error_message", "Room not found or expired!");
        return;
      }

      socket.join(roomId);
      let assignedColor: "w" | "b" | "spectator" = "spectator";
      let isReconnecting = false;

      if (room.whitePlayerId === playerId) {
        room.whiteSocketId = socket.id;
        assignedColor = "w";
        isReconnecting = true;

        if (room.disconnectTimers.white) {
          clearTimeout(room.disconnectTimers.white);
          room.disconnectTimers.white = undefined;
        }
      } else if (room.blackPlayerId === playerId) {
        room.blackSocketId = socket.id;
        assignedColor = "b";
        isReconnecting = true;

        if (room.disconnectTimers.black) {
          clearTimeout(room.disconnectTimers.black);
          room.disconnectTimers.black = undefined;
        }
      } else if (!room.whitePlayerId) {
        room.whitePlayerId = playerId;
        room.whiteSocketId = socket.id;
        assignedColor = "w";
      } else if (!room.blackPlayerId) {
        room.blackPlayerId = playerId;
        room.blackSocketId = socket.id;
        assignedColor = "b";
      }

      if (
        room.whitePlayerId &&
        room.blackPlayerId &&
        room.status === "waiting"
      ) {
        if (room.cleanupHandle) {
          clearTimeout(room.cleanupHandle);
          room.cleanupHandle = undefined;
        }
        room.status = "playing";
        room.clock.lastMoveAt = Date.now();
        scheduleTimeout(room);
      }

      socket.emit("init_game", {
        color: assignedColor,
        state: getRoomState(room),
      });

      // On reconnect, tell the others this player is back online
      if (
        isReconnecting &&
        (assignedColor === "w" || assignedColor === "b") &&
        room.status === "playing"
      ) {
        socket.to(roomId).emit("opponent_status", {
          color: assignedColor,
          online: true,
        });
      }

      if (isReconnecting && room.status === "finished") {
        socket.to(roomId).emit("opponent_returned");
      }

      socket.to(roomId).emit("room_updated", getRoomState(room));
    },
  );

  // ------------------------------------------
  // C. RANDOM MATCHMAKING
  // ------------------------------------------
  socket.on(
    "find_random_match",
    ({ playerId, minutes }: { playerId: string; minutes?: number }) => {
    const timeControl = parseTimeControl(minutes);
    const waiting = matchmaking.waiting[timeControl];

    if (waiting && waiting.socket.connected && waiting.playerId !== playerId) {
      const opponent = waiting;
      delete matchmaking.waiting[timeControl];

      const roomId = newRoomId();
      const room = createNewRoom(roomId, timeControl);
      if (room.cleanupHandle) {
        clearTimeout(room.cleanupHandle);
        room.cleanupHandle = undefined;
      }

      const isOpponentWhite = Math.random() < 0.5;

      if (isOpponentWhite) {
        room.whitePlayerId = opponent.playerId;
        room.whiteSocketId = opponent.socket.id;
        room.blackPlayerId = playerId;
        room.blackSocketId = socket.id;
      } else {
        room.whitePlayerId = playerId;
        room.whiteSocketId = socket.id;
        room.blackPlayerId = opponent.playerId;
        room.blackSocketId = opponent.socket.id;
      }

      room.status = "playing";
      room.clock.lastMoveAt = Date.now();
      rooms[roomId] = room;

      opponent.socket.join(roomId);
      socket.join(roomId);

      scheduleTimeout(room);

      opponent.socket.emit("match_found", {
        roomId,
        color: isOpponentWhite ? "w" : "b",
        state: getRoomState(room),
      });

      socket.emit("match_found", {
        roomId,
        color: isOpponentWhite ? "b" : "w",
        state: getRoomState(room),
      });
    } else {
      // A socket can only wait in one queue at a time
      removeFromMatchmaking(socket.id);
      matchmaking.waiting[timeControl] = { socket, playerId };
      socket.emit("waiting_for_match");
    }
  },
  );

  socket.on("cancel_matchmaking", () => {
    removeFromMatchmaking(socket.id);
  });
}
