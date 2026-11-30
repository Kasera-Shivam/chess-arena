import type { Room, WaitingPlayer } from "./types";

export const rooms: Record<string, Room> = {};

// One waiting player per time control (key = minutes)
export const matchmaking: { waiting: Record<number, WaitingPlayer | undefined> } =
  { waiting: {} };

/** Remove a socket from every matchmaking queue */
export function removeFromMatchmaking(socketId: string) {
  for (const key of Object.keys(matchmaking.waiting)) {
    const minutes = Number(key);
    if (matchmaking.waiting[minutes]?.socket.id === socketId) {
      delete matchmaking.waiting[minutes];
    }
  }
}
