import { ArrowLeft, Equal, Flag, RotateCcw, Swords, Trophy } from "lucide-react";
import { AUTO_LOBBY_SECONDS } from "@/lib/chess";
import type { Color, PlayerColor } from "@/types/chess";

interface GameOverModalProps {
  winner?: Color | "draw";
  endReason?: string;
  playerColor: PlayerColor;
  isSpectator: boolean;
  lobbyCountdown: number | null;
  myRematch: boolean;
  opponentRematch: boolean;
  opponentLeft: boolean;
  onRematch: () => void;
  onNewMatch: () => void;
  onBackToLobby: () => void;
}

const GameOverModal = ({
  winner,
  endReason,
  playerColor,
  isSpectator,
  lobbyCountdown,
  myRematch,
  opponentRematch,
  opponentLeft,
  onRematch,
  onNewMatch,
  onBackToLobby,
}: GameOverModalProps) => {
  const isDraw = winner === "draw";
  const iWon = !isSpectator && winner === playerColor;

  const title = isDraw
    ? "Draw"
    : isSpectator
      ? `${winner === "w" ? "White" : "Black"} Won`
      : iWon
        ? "You Won!"
        : "You Lost";

  const tone = isDraw
    ? { text: "text-zinc-200", ring: "ring-zinc-400/40", bg: "bg-zinc-500/15" }
    : isSpectator || iWon
      ? { text: "text-emerald-400", ring: "ring-emerald-400/40", bg: "bg-emerald-500/15" }
      : { text: "text-red-400", ring: "ring-red-400/40", bg: "bg-red-500/15" };

  const Icon = isDraw ? Equal : isSpectator || iWon ? Trophy : Flag;

  const rematchLabel = opponentLeft
    ? "Opponent left"
    : myRematch
      ? "Waiting for opponent..."
      : opponentRematch
        ? "Accept Rematch"
        : "Rematch";

  const secondsLeft = lobbyCountdown ?? AUTO_LOBBY_SECONDS;

  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/55 p-3 backdrop-blur-[2px]">
      <div className="flex w-full max-w-[19rem] flex-col items-center gap-3 rounded-2xl bg-zinc-900/95 p-5 text-center shadow-2xl ring-1 ring-white/10">
        <div
          className={`flex size-14 items-center justify-center rounded-full ring-2 ${tone.bg} ${tone.ring}`}
        >
          <Icon className={`size-7 ${tone.text}`} />
        </div>

        <div>
          <h2 className={`text-2xl font-extrabold tracking-tight ${tone.text}`}>
            {title}
          </h2>
          <p className="mt-0.5 text-sm text-zinc-400">
            by {endReason || "Game Over"}
          </p>
        </div>

        {!isSpectator && (
          <>
            {opponentRematch && !opponentLeft && !myRematch && (
              <p className="animate-pulse text-xs font-semibold text-amber-300">
                Your opponent wants a rematch!
              </p>
            )}

            <div className="flex w-full flex-col gap-2">
              <button
                onClick={onRematch}
                disabled={opponentLeft || myRematch}
                className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition disabled:cursor-not-allowed ${
                  opponentRematch && !myRematch && !opponentLeft
                    ? "bg-linear-to-b from-amber-300 to-amber-500 text-zinc-900 ring-2 ring-amber-300/60"
                    : "bg-linear-to-b from-amber-300 to-amber-500 text-zinc-900 disabled:opacity-50"
                }`}
              >
                <RotateCcw className="size-4" />
                {rematchLabel}
              </button>

              <button
                onClick={onNewMatch}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-white/10 py-2.5 text-sm font-semibold text-zinc-100 ring-1 ring-white/10 transition hover:bg-white/15"
              >
                <Swords className="size-4" />
                New Match
              </button>
            </div>
          </>
        )}

        <button
          onClick={onBackToLobby}
          className="flex cursor-pointer items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-zinc-200"
        >
          <ArrowLeft className="size-3.5" />
          Back to Lobby
        </button>

        <div className="w-full">
          <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-amber-400 transition-[width] duration-1000 ease-linear"
              style={{ width: `${(secondsLeft / AUTO_LOBBY_SECONDS) * 100}%` }}
            />
          </div>
          <p className="mt-1.5 text-[11px] text-zinc-500">
            Returning to lobby in {secondsLeft}s
          </p>
        </div>
      </div>
    </div>
  );
};

export default GameOverModal;
