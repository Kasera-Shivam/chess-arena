const BACK_RANK = ["♜", "♞", "♝", "♛", "♚", "♝", "♞", "♜"];
const PAWN = "♟\uFE0E";

/** Decorative starting-position board for the lobby */
const LobbyBoardPreview = () => {
  const rows: { piece: string; white: boolean }[][] = [
    BACK_RANK.map((piece) => ({ piece, white: false })),
    Array.from({ length: 8 }, () => ({ piece: PAWN, white: false })),
    ...Array.from({ length: 4 }, () =>
      Array.from({ length: 8 }, () => ({ piece: "", white: false })),
    ),
    Array.from({ length: 8 }, () => ({ piece: PAWN, white: true })),
    BACK_RANK.map((piece) => ({ piece, white: true })),
  ];

  return (
    <div
      aria-hidden
      className="grid aspect-square w-44 grid-cols-8 overflow-hidden rounded-lg shadow-2xl ring-4 ring-amber-900/60 sm:w-52"
    >
      {rows.flatMap((row, r) =>
        row.map((cell, c) => (
          <div
            key={`${r}-${c}`}
            className={`flex items-center justify-center text-[15px] leading-none sm:text-[18px] ${
              (r + c) % 2 === 0 ? "bg-[#f0d9b5]" : "bg-[#b58863]"
            } ${
              cell.white
                ? "text-white [text-shadow:0_1px_2px_rgba(0,0,0,0.8)]"
                : "text-zinc-900"
            }`}
          >
            {cell.piece}
          </div>
        )),
      )}
    </div>
  );
};

export default LobbyBoardPreview;
