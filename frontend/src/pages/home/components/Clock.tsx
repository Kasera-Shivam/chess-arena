import { useEffect, useState } from "react";
import { formatTime, LOW_TIME_MS } from "@/lib/chess";
import { playSound } from "@/lib/sounds";

interface ClockProps {
  /** Time left at the moment of `syncedAt` */
  baseMs: number;
  syncedAt: number;
  /** True while this side's clock is counting down */
  isTurn: boolean;
  /** Play a tick sound in the last 10 seconds (only for your own clock) */
  tickSound: boolean;
}

/**
 * Draws the live countdown. It owns its own 100ms timer, so the rest of the
 * page (including the board) does not re-render while the clock is ticking.
 */
const Clock = ({ baseMs, syncedAt, isTurn, tickSound }: ClockProps) => {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!isTurn) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(id);
  }, [isTurn, syncedAt]);

  const remaining = isTurn
    ? Math.max(0, baseMs - Math.max(0, now - syncedAt))
    : baseMs;
  const seconds = Math.ceil(remaining / 1000);
  const isLow = isTurn && remaining <= LOW_TIME_MS;

  useEffect(() => {
    if (tickSound && isTurn && seconds > 0 && seconds <= LOW_TIME_MS / 1000) {
      playSound("tick");
    }
  }, [seconds, tickSound, isTurn]);

  return (
    <div
      className={`rounded-lg px-3 py-1.5 font-mono text-xl font-bold tabular-nums transition-colors ${
        isLow
          ? "animate-pulse bg-red-600 text-white"
          : isTurn
            ? "bg-amber-400 text-zinc-900"
            : "bg-black/40 text-zinc-300"
      }`}
    >
      {formatTime(remaining)}
    </div>
  );
};

export default Clock;
