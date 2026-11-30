import { useState } from "react";
import { Timer, Volume2, VolumeX } from "lucide-react";
import { getTimeControlLabel } from "@/lib/chess";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import type { Color, GameStatus } from "@/types/chess";

interface GameHeaderProps {
  roomId: string;
  isConnected: boolean;
  timeControl: number;
  isSpectator: boolean;
  gameStatus: GameStatus;
  playerColor: Color | "spectator";
  drawOfferedBy: Color | null;
  soundOn: boolean;
  onToggleSound: () => void;
  onResign: () => void;
  onOfferDraw: () => void;
  onLeave: () => void;
}

const pill =
  "cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold transition disabled:cursor-default disabled:opacity-50";

const GameHeader = ({
  roomId,
  isConnected,
  timeControl,
  isSpectator,
  gameStatus,
  playerColor,
  drawOfferedBy,
  soundOn,
  onToggleSound,
  onResign,
  onOfferDraw,
  onLeave,
}: GameHeaderProps) => {
  const [copied, setCopied] = useState(false);

  function copyInviteLink() {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const canAct = gameStatus === "playing" && !isSpectator;
  const iOfferedDraw = drawOfferedBy !== null && drawOfferedBy === playerColor;

  return (
    <div className="flex items-center justify-between gap-2 px-3 text-xs sm:px-0">
      <div className="flex min-w-0 items-center gap-2">
        <span className="truncate font-mono text-zinc-400">
          Room <strong className="text-zinc-100">{roomId}</strong>
        </span>
        <button
          onClick={copyInviteLink}
          className={`${pill} bg-white/10 whitespace-nowrap text-zinc-200 hover:bg-white/15`}
        >
          {copied ? "Copied!" : "Copy Link"}
        </button>
        <span className="flex items-center gap-1 rounded-lg bg-white/10 px-2 py-1 text-[11px] font-semibold whitespace-nowrap text-zinc-200">
          <Timer className="size-3" />
          {timeControl} min
          <span className="hidden text-zinc-400 min-[420px]:inline">
            {getTimeControlLabel(timeControl)}
          </span>
        </span>
        {isSpectator && (
          <span className="rounded-lg bg-amber-400/15 px-2 py-1 text-[11px] font-semibold whitespace-nowrap text-amber-300">
            Spectating
          </span>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <button
          onClick={onToggleSound}
          aria-label={soundOn ? "Mute sounds" : "Unmute sounds"}
          title={soundOn ? "Sound on" : "Sound off"}
          className="cursor-pointer rounded-lg p-1.5 text-zinc-400 hover:bg-white/10 hover:text-zinc-100"
        >
          {soundOn ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}
        </button>

        {isSpectator && (
          <button
            onClick={onLeave}
            className={`${pill} bg-white/10 text-zinc-200 hover:bg-white/15`}
          >
            Leave
          </button>
        )}

        {canAct && (
          <>
            <button
              disabled={!isConnected || iOfferedDraw}
              onClick={onOfferDraw}
              className={`${pill} bg-white/10 text-zinc-200 hover:bg-white/15`}
            >
              {iOfferedDraw ? "Draw offered" : "Draw"}
            </button>

            <AlertDialog>
              <AlertDialogTrigger asChild>
                <button
                  disabled={!isConnected}
                  className={`${pill} bg-red-500/15 text-red-300 hover:bg-red-500/25`}
                >
                  Resign
                </button>
              </AlertDialogTrigger>
              <AlertDialogContent size="sm">
                <AlertDialogHeader>
                  <AlertDialogTitle>Resign this game?</AlertDialogTitle>
                  <AlertDialogDescription>
                    You will lose the game and your opponent will win.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={onResign}>Resign</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </>
        )}
      </div>
    </div>
  );
};

export default GameHeader;
