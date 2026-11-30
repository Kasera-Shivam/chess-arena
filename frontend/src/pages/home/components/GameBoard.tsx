import { useState } from "react";
import { Chessboard } from "react-chessboard";
import { PIECE_SYMBOLS } from "@/lib/chess";
import type { GameStatus } from "@/types/chess";

interface GameBoardProps {
  roomId: string;
  fen: string;
  isBlack: boolean;
  gameStatus: GameStatus;
  squareStyles: Record<string, React.CSSProperties>;
  pendingPromotion: boolean;
  onDrop: (args: {
    sourceSquare: string;
    targetSquare: string | null;
  }) => boolean;
  onSquareClick: (args: { square: string }) => void;
  onSelectPromotion: (piece: "q" | "r" | "b" | "n") => void;
  onCancelPromotion: () => void;
  /** Overlay rendered on top of the board (e.g. the game-over modal) */
  children?: React.ReactNode;
}

const GameBoard = ({
  roomId,
  fen,
  isBlack,
  gameStatus,
  squareStyles,
  pendingPromotion,
  onDrop,
  onSquareClick,
  onSelectPromotion,
  onCancelPromotion,
  children,
}: GameBoardProps) => {
  const [copied, setCopied] = useState(false);

  function copyInviteLink() {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    // Full width on mobile, height-capped on desktop.
    // touch-none: no page scrolling while dragging a piece.
    <div className="relative mx-auto aspect-square w-full max-w-[min(100%,calc(100dvh-16rem))] touch-none select-none">
      <Chessboard
        options={{
          position: fen,
          boardOrientation: isBlack ? "black" : "white",
          onPieceDrop: onDrop,
          onSquareClick: onSquareClick,
          squareStyles,
          lightSquareStyle: { backgroundColor: "#f0d9b5" },
          darkSquareStyle: { backgroundColor: "#b58863" },
          boardStyle: {
            borderRadius: "6px",
            boxShadow: "0 12px 40px rgba(0,0,0,0.55)",
          },
        }}
      />

      {/* Waiting for a friend */}
      {gameStatus === "waiting" && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 rounded-md bg-black/65 p-4 text-center backdrop-blur-[2px]">
          <div className="size-6 animate-spin rounded-full border-2 border-amber-300 border-t-transparent" />
          <p className="text-base font-semibold text-zinc-100">
            Waiting for your friend to join...
          </p>
          <p className="font-mono text-xs text-zinc-400">
            Room code: <span className="text-amber-300">{roomId}</span>
          </p>
          <button
            onClick={copyInviteLink}
            className="cursor-pointer rounded-xl bg-linear-to-b from-amber-300 to-amber-500 px-4 py-2 text-sm font-bold text-zinc-900 shadow"
          >
            {copied ? "Link Copied!" : "Copy Invite Link"}
          </button>
        </div>
      )}

      {/* Promotion picker */}
      {pendingPromotion && (
        <div
          onClick={onCancelPromotion}
          className="absolute inset-0 z-10 flex items-center justify-center rounded-md bg-black/60 backdrop-blur-[2px]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex flex-col items-center gap-2 rounded-2xl bg-zinc-900/95 p-3 shadow-2xl ring-1 ring-white/10"
          >
            <p className="text-xs font-semibold text-zinc-400">Promote to</p>
            <div className="flex gap-2">
              {(["q", "r", "b", "n"] as const).map((p) => (
                <button
                  key={p}
                  onClick={() => onSelectPromotion(p)}
                  className="flex size-14 cursor-pointer items-center justify-center rounded-xl bg-[#f0d9b5] text-4xl text-zinc-900 transition hover:scale-105 hover:bg-amber-200"
                >
                  {PIECE_SYMBOLS.b[p]}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {children}
    </div>
  );
};

export default GameBoard;
