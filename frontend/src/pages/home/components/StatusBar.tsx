import { useEffect, useRef, useState } from "react";
import { socket } from "@/lib/socket";

interface StatusBarProps {
  isConnected: boolean;
  /** Move list (SAN). Leave undefined to hide the moves area (e.g. in the lobby). */
  moves?: string[];
}

/** Connection status + live ping */
const ConnectionChip = ({ isConnected }: { isConnected: boolean }) => {
  const [ping, setPing] = useState<number | null>(null);

  useEffect(() => {
    const onPong = (sentAt: number) => setPing(Date.now() - sentAt);
    socket.on("pong_check", onPong);

    const sendPing = () => {
      if (socket.connected) socket.emit("ping_check", Date.now());
    };
    sendPing();
    const id = setInterval(sendPing, 3000);

    return () => {
      clearInterval(id);
      socket.off("pong_check", onPong);
    };
  }, []);

  const pingColor =
    ping === null
      ? "text-zinc-400"
      : ping < 120
        ? "text-emerald-400"
        : ping < 250
          ? "text-amber-400"
          : "text-red-400";

  return (
    <div className="flex shrink-0 items-center gap-1.5 rounded-lg bg-black/30 px-2 py-1 text-[11px] font-semibold">
      <span
        className={`size-2 rounded-full ${
          isConnected ? "bg-emerald-500" : "animate-pulse bg-red-500"
        }`}
      />
      <span className={isConnected ? "text-zinc-200" : "text-red-300"}>
        {isConnected ? "Connected" : "Reconnecting..."}
      </span>
      {isConnected && ping !== null && (
        <span className={`font-mono ${pingColor}`}>{ping} ms</span>
      )}
    </div>
  );
};

/**
 * Fixed-height top bar: connection status on the left and the moves played so
 * far on the right (horizontally scrollable). Height never changes, so the
 * layout does not jump when the first move is played.
 */
const StatusBar = ({ isConnected, moves }: StatusBarProps) => {
  const movesRef = useRef<HTMLDivElement>(null);
  const moveCount = moves?.length ?? 0;

  // Keep the latest move in view
  useEffect(() => {
    const el = movesRef.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, [moveCount]);

  const pairs: { no: number; white: string; black?: string }[] = [];
  if (moves) {
    for (let i = 0; i < moves.length; i += 2) {
      pairs.push({ no: i / 2 + 1, white: moves[i]!, black: moves[i + 1] });
    }
  }
  const lastIndex = moves ? moves.length - 1 : -1;

  return (
    <div className="flex h-10 w-full shrink-0 items-center gap-2 px-3 sm:px-0">
      <ConnectionChip isConnected={isConnected} />

      {moves && (
        <div
          ref={movesRef}
          className="flex h-full min-w-0 flex-1 scrollbar-none items-center gap-3 overflow-x-auto rounded-lg bg-black/25 px-3 font-mono text-xs whitespace-nowrap text-zinc-400 [&::-webkit-scrollbar]:hidden"
        >
          {pairs.length === 0 ? (
            <span className="text-zinc-500">No moves yet</span>
          ) : (
            pairs.map((p, i) => {
              const whiteIdx = i * 2;
              return (
                <span key={p.no} className="shrink-0">
                  <span className="opacity-60">{p.no}.</span>{" "}
                  <span
                    className={
                      whiteIdx === lastIndex
                        ? "rounded bg-amber-400/25 px-1 font-bold text-amber-300"
                        : "font-semibold text-zinc-100"
                    }
                  >
                    {p.white}
                  </span>
                  {p.black && (
                    <span
                      className={`ml-1 ${
                        whiteIdx + 1 === lastIndex
                          ? "rounded bg-amber-400/25 px-1 font-bold text-amber-300"
                          : "text-zinc-300"
                      }`}
                    >
                      {p.black}
                    </span>
                  )}
                </span>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};

export default StatusBar;
