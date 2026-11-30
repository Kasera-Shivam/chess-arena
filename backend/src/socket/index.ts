import type { Server, Socket } from "socket.io";
import { registerConnectionHandlers } from "./connection";
import { registerLobbyHandlers } from "./lobby";
import { registerGameHandlers } from "./game";

export function registerSocketHandlers(io: Server) {
  io.on("connection", (socket: Socket) => {
    console.log(`Connected: ${socket.id}`);

    registerConnectionHandlers(socket);
    registerLobbyHandlers(socket);
    registerGameHandlers(socket);
  });
}
