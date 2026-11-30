import { useState } from "react";
import { Crown, Swords, Users } from "lucide-react";
import {
  DEFAULT_TIME_CONTROL,
  TIME_CONTROLS,
  getTimeControlLabel,
} from "@/lib/chess";
import StatusBar from "./StatusBar";
import LobbyBoardPreview from "./LobbyBoardPreview";

interface LobbyProps {
  isConnected: boolean;
  isSearchingMatch: boolean;
  errorMsg: string | null;
  onFindMatch: (minutes: number) => void;
  onCancelMatch: () => void;
  onCreateRoom: (minutes: number) => void;
  onJoinRoom: (code: string) => void;
}

const FLOATING_PIECES = [
  { glyph: "♞", className: "top-[8%] left-[6%] text-8xl [--r:-12deg]" },
  { glyph: "♛", className: "top-[14%] right-[7%] text-9xl [--r:10deg] [animation-delay:-2s]" },
  { glyph: "♜", className: "bottom-[10%] left-[9%] text-8xl [--r:8deg] [animation-delay:-4s]" },
  { glyph: "♝", className: "right-[8%] bottom-[8%] text-8xl [--r:-8deg] [animation-delay:-1s]" },
];

const Lobby = ({
  isConnected,
  isSearchingMatch,
  errorMsg,
  onFindMatch,
  onCancelMatch,
  onCreateRoom,
  onJoinRoom,
}: LobbyProps) => {
  const [joinInput, setJoinInput] = useState("");
  const [minutes, setMinutes] = useState<number>(() => {
    const saved = Number(localStorage.getItem("chess_time_control"));
    return TIME_CONTROLS.some((t) => t.minutes === saved)
      ? saved
      : DEFAULT_TIME_CONTROL;
  });

  function selectTime(value: number) {
    setMinutes(value);
    localStorage.setItem("chess_time_control", String(value));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onJoinRoom(joinInput);
  }

  return (
    <div className="game-bg relative flex min-h-dvh w-full items-center justify-center overflow-hidden p-4">
      <div className="checker-bg pointer-events-none absolute inset-0" />

      {/* Top bar: connection status */}
      <div className="absolute inset-x-0 top-0 z-20 p-2">
        <StatusBar isConnected={isConnected} />
      </div>

      {FLOATING_PIECES.map((p) => (
        <span
          key={p.glyph}
          aria-hidden
          className={`animate-float pointer-events-none absolute hidden text-amber-100/10 select-none md:block ${p.className}`}
        >
          {p.glyph}
        </span>
      ))}

      <div className="relative z-10 flex w-full max-w-md flex-col items-center gap-6">
        {/* Title */}
        <header className="flex flex-col items-center gap-2 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-amber-400/15 ring-1 ring-amber-400/40">
            <Crown className="size-6 text-amber-300" />
          </div>
          <h1 className="bg-linear-to-b from-amber-100 to-amber-400 bg-clip-text text-4xl font-extrabold tracking-tight text-transparent sm:text-5xl">
            Chess Arena
          </h1>
          <p className="text-sm text-zinc-400">
            Real-time multiplayer • {minutes} min {getTimeControlLabel(minutes)}
          </p>
        </header>

        <LobbyBoardPreview />

        {/* Panel */}
        <div className="flex w-full flex-col gap-4 rounded-2xl bg-zinc-900/70 p-5 shadow-2xl ring-1 ring-white/10 backdrop-blur">
          {!isConnected && (
            <div className="animate-pulse rounded-lg bg-red-500/15 p-2.5 text-center text-xs font-semibold text-red-300">
              Connecting to server...
            </div>
          )}

          {errorMsg && (
            <div className="rounded-lg bg-red-500/15 p-3 text-center text-sm font-medium text-red-300">
              {errorMsg}
            </div>
          )}

          {/* Time control */}
          <div className="flex flex-col gap-2">
            <span className="text-[11px] font-semibold tracking-wider text-zinc-500 uppercase">
              Time control
            </span>
            <div className="grid grid-cols-3 gap-2">
              {TIME_CONTROLS.map((t) => (
                <button
                  key={t.minutes}
                  disabled={isSearchingMatch}
                  onClick={() => selectTime(t.minutes)}
                  className={`flex cursor-pointer flex-col items-center rounded-xl py-2 transition disabled:cursor-not-allowed disabled:opacity-50 ${
                    minutes === t.minutes
                      ? "bg-amber-400/15 text-amber-200 ring-2 ring-amber-400"
                      : "bg-white/5 text-zinc-300 ring-1 ring-white/10 hover:bg-white/10"
                  }`}
                >
                  <span className="text-lg leading-none font-extrabold">
                    {t.minutes}
                    <span className="ml-0.5 text-xs font-semibold">min</span>
                  </span>
                  <span className="mt-1 text-[11px] text-zinc-400">
                    {t.label}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {isSearchingMatch ? (
            <div className="flex flex-col items-center gap-3 rounded-xl bg-amber-400/10 p-4 text-center ring-1 ring-amber-400/30">
              <div className="size-6 animate-spin rounded-full border-2 border-amber-300 border-t-transparent" />
              <p className="text-sm font-semibold text-amber-200">
                Searching for a {minutes} min opponent...
              </p>
              <button
                onClick={onCancelMatch}
                className="cursor-pointer rounded-lg bg-white/10 px-4 py-1.5 text-xs font-medium text-zinc-200 hover:bg-white/15"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              disabled={!isConnected}
              onClick={() => onFindMatch(minutes)}
              className="flex w-full cursor-pointer items-center justify-center gap-3 rounded-xl bg-linear-to-b from-amber-300 to-amber-500 px-4 py-3.5 text-left font-bold text-zinc-900 shadow-lg shadow-amber-500/20 transition hover:brightness-105 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Swords className="size-6" />
              <span className="flex flex-col leading-tight">
                <span className="text-base">Play Online</span>
                <span className="text-xs font-medium text-zinc-800/80">
                  Match with a random opponent
                </span>
              </span>
            </button>
          )}

          <div className="relative flex items-center justify-center">
            <span className="z-10 bg-zinc-900 px-2 text-[11px] tracking-wider text-zinc-500 uppercase">
              or play with a friend
            </span>
            <div className="absolute inset-x-0 h-px bg-white/10" />
          </div>

          <button
            disabled={!isConnected}
            onClick={() => onCreateRoom(minutes)}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-white/8 py-3 text-sm font-semibold text-zinc-100 ring-1 ring-white/10 transition hover:bg-white/12 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Users className="size-4" />
            Create Private Room
          </button>

          <form onSubmit={handleSubmit} className="flex gap-2">
            <input
              type="text"
              placeholder="Enter room code (e.g. a8f39k2b)"
              value={joinInput}
              onChange={(e) => setJoinInput(e.target.value)}
              className="min-w-0 flex-1 rounded-lg bg-black/30 px-3 py-2.5 text-sm text-zinc-100 ring-1 ring-white/10 outline-none placeholder:text-zinc-500 focus:ring-amber-400/60"
            />
            <button
              disabled={!isConnected}
              type="submit"
              className="cursor-pointer rounded-lg bg-white/10 px-5 py-2.5 text-sm font-semibold text-zinc-100 hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Join
            </button>
          </form>
        </div>

      </div>
    </div>
  );
};

export default Lobby;
