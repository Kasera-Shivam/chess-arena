interface DrawOfferBarProps {
  onAccept: () => void;
  onDecline: () => void;
}

const DrawOfferBar = ({ onAccept, onDecline }: DrawOfferBarProps) => (
  <div className="mx-2 flex items-center justify-between gap-2 rounded-xl bg-amber-400/10 px-3 py-2 text-sm ring-1 ring-amber-400/40 sm:mx-0">
    <span className="font-medium text-amber-200">Opponent offers a draw</span>
    <div className="flex gap-2">
      <button
        onClick={onAccept}
        className="cursor-pointer rounded-lg bg-amber-400 px-3 py-1 text-xs font-bold text-zinc-900 hover:brightness-105"
      >
        Accept
      </button>
      <button
        onClick={onDecline}
        className="cursor-pointer rounded-lg bg-white/10 px-3 py-1 text-xs font-semibold text-zinc-200 hover:bg-white/15"
      >
        Decline
      </button>
    </div>
  </div>
);

export default DrawOfferBar;
