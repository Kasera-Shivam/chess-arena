import Clock from "./Clock";

export interface PlayerBarData {
  label: string;
  avatar: string;
  captured: string[];
  capturedSymbols: Record<string, string>;
  advantage: number;
  /** Clock: time left at `syncedAt` */
  baseMs: number;
  syncedAt: number;
  /** Play tick sound in the last 10 seconds */
  tickSound: boolean;
  isTurn: boolean;
  isOnline: boolean;
  /** Show the online/offline dot */
  showStatus: boolean;
  /** Text of the offline badge (null = no badge) */
  offlineText: string | null;
  /** Highlight the avatar (your own side) */
  accent?: boolean;
}

const PlayerBar = ({ player }: { player: PlayerBarData }) => {
  return (
    <div
      className={`mx-2 flex items-center justify-between rounded-xl px-3 py-2 transition sm:mx-0 ${
        player.isTurn
          ? "bg-amber-400/10 ring-1 ring-amber-400/50"
          : "bg-white/5 ring-1 ring-white/5"
      }`}
    >
      <div className="flex min-w-0 items-center gap-3">
        <div
          className={`relative flex size-10 shrink-0 items-center justify-center rounded-lg text-base font-extrabold ${
            player.accent
              ? "bg-linear-to-b from-amber-300 to-amber-500 text-zinc-900"
              : "bg-zinc-700 text-zinc-100"
          }`}
        >
          {player.avatar}
          {player.showStatus && (
            <span
              className={`absolute -right-0.5 -bottom-0.5 size-3 rounded-full ring-2 ring-zinc-900 ${
                player.isOnline
                  ? "bg-emerald-500"
                  : "animate-pulse bg-amber-500"
              }`}
            />
          )}
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <p className="truncate text-sm leading-none font-semibold text-zinc-100">
              {player.label}
            </p>
            {player.offlineText && (
              <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[11px] font-medium whitespace-nowrap text-amber-400">
                {player.offlineText}
              </span>
            )}
          </div>
          <div className="mt-1 flex min-h-5 items-center gap-1 text-base text-zinc-400">
            {player.captured.length > 0 ? (
              <span className="tracking-tight">
                {player.captured.map((p, i) => (
                  <span key={i}>{player.capturedSymbols[p]}</span>
                ))}
              </span>
            ) : (
              <span className="text-xs text-zinc-500">No captures</span>
            )}
            {player.advantage > 0 && (
              <span className="ml-1 text-xs font-semibold text-zinc-300">
                +{player.advantage}
              </span>
            )}
          </div>
        </div>
      </div>

      <Clock
        baseMs={player.baseMs}
        syncedAt={player.syncedAt}
        isTurn={player.isTurn}
        tickSound={player.tickSound}
      />
    </div>
  );
};

export default PlayerBar;
