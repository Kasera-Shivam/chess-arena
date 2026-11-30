import { useCallback, useState } from "react";
import { INITIAL_TIME_MS } from "@/lib/chess";
import type { Color } from "@/types/chess";

export interface ClockState {
  whiteTime: number;
  blackTime: number;
  /** When whiteTime / blackTime were last synced (ms timestamp) */
  syncedAt: number;
}

/**
 * Stores the last known clock values. It only changes on events (server sync,
 * your own move), so the page does not re-render while the clock is ticking.
 * The live countdown is drawn by the <Clock /> component itself.
 */
export function useGameClock() {
  const [clock, setClock] = useState<ClockState>({
    whiteTime: INITIAL_TIME_MS,
    blackTime: INITIAL_TIME_MS,
    syncedAt: Date.now(),
  });

  /** Set the exact times received from the server */
  const syncClock = useCallback((white: number, black: number) => {
    setClock({ whiteTime: white, blackTime: black, syncedAt: Date.now() });
  }, []);

  /** Right after your own move, deduct the elapsed time from your clock */
  const commitOwnMove = useCallback((color: Color) => {
    setClock((prev) => {
      const now = Date.now();
      const elapsed = now - prev.syncedAt;
      return color === "w"
        ? { ...prev, whiteTime: Math.max(0, prev.whiteTime - elapsed), syncedAt: now }
        : { ...prev, blackTime: Math.max(0, prev.blackTime - elapsed), syncedAt: now };
    });
  }, []);

  return { clock, syncClock, commitOwnMove };
}
