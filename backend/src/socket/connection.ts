import type { Socket } from "socket.io";
import { io } from "../server";
import { removeFromMatchmaking, rooms } from "../store";
import { DISCONNECT_GRACE_MS } from "../config";
import { finishRoom, getRoomState } from "../services/roomService";

export function registerConnectionHandlers(socket: Socket) {
  // Live ping / latency check
  socket.on("ping_check", (clientTimestamp: number) => {
    socket.emit("pong_check", clientTimestamp);
  });

  // Disconnect + 30s grace period timer
  socket.on("disconnect", () => {
    console.log(`Disconnected: ${socket.id}`);

    removeFromMatchmaking(socket.id);

    for (const roomId in rooms) {
      const room = rooms[roomId]!;
      const isWhite = room.whiteSocketId === socket.id;
      const isBlack = room.blackSocketId === socket.id;

      if (!isWhite && !isBlack) continue;

      if (isWhite) room.whiteSocketId = undefined;
      if (isBlack) room.blackSocketId = undefined;

      if (room.status === "finished") {
        room.rematchBy = [];
        io.to(roomId).emit("rematch_update", { rematchBy: [] });
        io.to(roomId).emit("opponent_left");
        continue;
      }

      if (room.status !== "playing") continue;

      const disconnectedColor = isWhite ? "w" : "b";

      // Send the color so players and spectators stay in sync
      io.to(roomId).emit("opponent_status", {
        color: disconnectedColor,
        online: false,
        graceSeconds: DISCONNECT_GRACE_MS / 1000,
      });

      if (isWhite && room.disconnectTimers.white) {
        clearTimeout(room.disconnectTimers.white);
      }
      if (isBlack && room.disconnectTimers.black) {
        clearTimeout(room.disconnectTimers.black);
      }

      const timer = setTimeout(() => {
        const stillOffline =
          disconnectedColor === "w" ? !room.whiteSocketId : !room.blackSocketId;

        if (room.status === "playing" && stillOffline) {
          finishRoom(
            room,
            disconnectedColor === "w" ? "b" : "w",
            "Opponent Abandoned",
          );
          io.to(roomId).emit("game_over", getRoomState(room));
        }
      }, DISCONNECT_GRACE_MS);

      if (isWhite) room.disconnectTimers.white = timer;
      else room.disconnectTimers.black = timer;
    }
  });
}
