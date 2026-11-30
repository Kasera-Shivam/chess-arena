import { PIECE_SYMBOLS, getCapturedData } from "@/lib/chess";
import { useChessGame } from "@/hooks/useChessGame";
import { useSoundEnabled } from "@/hooks/useSoundEnabled";
import DrawOfferBar from "./components/DrawOfferBar";
import GameBoard from "./components/GameBoard";
import GameOverModal from "./components/GameOverModal";
import GameHeader from "./components/GameHeader";
import Lobby from "./components/Lobby";
import StatusBar from "./components/StatusBar";
import PlayerBar, { type PlayerBarData } from "./components/PlayerBar";

const Home = () => {
  const game = useChessGame();
  const { soundOn, toggleSound } = useSoundEnabled();

  const {
    roomId,
    isConnected,
    isSpectator,
    isBlack,
    gameStatus,
    turn,
    playerColor,
    fen,
  } = game;

  // ---------- Lobby ----------
  if (!roomId) {
    return (
      <Lobby
        isConnected={isConnected}
        isSearchingMatch={game.isSearchingMatch}
        errorMsg={game.errorMsg}
        onFindMatch={game.findRandomMatch}
        onCancelMatch={game.cancelMatchmaking}
        onCreateRoom={game.createRoom}
        onJoinRoom={game.joinRoom}
      />
    );
  }

  // ---------- Game ----------
  const { whiteCaptured, blackCaptured, whiteAdvantage, blackAdvantage } =
    getCapturedData(fen);
  const playing = gameStatus === "playing";

  // Top = opponent (Black for spectators), Bottom = you (White for spectators)
  const topPlayer: PlayerBarData = {
    label: isSpectator
      ? "Black"
      : gameStatus === "waiting"
        ? "Waiting for opponent..."
        : `Opponent (${isBlack ? "White" : "Black"})`,
    avatar: isSpectator ? "B" : "O",
    captured: isBlack ? whiteCaptured : blackCaptured,
    capturedSymbols: isBlack ? PIECE_SYMBOLS.b : PIECE_SYMBOLS.w,
    advantage: isBlack ? whiteAdvantage : blackAdvantage,
    baseMs: isBlack ? game.clock.whiteTime : game.clock.blackTime,
    syncedAt: game.clock.syncedAt,
    tickSound: false,
    isTurn:
      playing && ((isBlack && turn === "w") || (!isBlack && turn === "b")),
    isOnline: isBlack ? game.whiteOnline : game.blackOnline,
    showStatus: playing,
    offlineText:
      playing && !(isBlack ? game.whiteOnline : game.blackOnline)
        ? isSpectator
          ? "Offline"
          : `Offline • Auto-win in ${game.disconnectCountdown ?? 30}s`
        : null,
  };

  const bottomOnline = isBlack ? game.blackOnline : game.whiteOnline;
  const bottomPlayer: PlayerBarData = {
    label: isSpectator ? "White" : `You (${isBlack ? "Black" : "White"})`,
    avatar: isSpectator ? "W" : "Y",
    captured: isBlack ? blackCaptured : whiteCaptured,
    capturedSymbols: isBlack ? PIECE_SYMBOLS.w : PIECE_SYMBOLS.b,
    advantage: isBlack ? blackAdvantage : whiteAdvantage,
    baseMs: isBlack ? game.clock.blackTime : game.clock.whiteTime,
    syncedAt: game.clock.syncedAt,
    tickSound: !isSpectator,
    isTurn:
      playing && ((isBlack && turn === "b") || (!isBlack && turn === "w")),
    isOnline: bottomOnline,
    showStatus: playing && isSpectator,
    offlineText: playing && isSpectator && !bottomOnline ? "Offline" : null,
    accent: true,
  };

  const opponentOfferedDraw =
    playing &&
    !isSpectator &&
    game.drawOfferedBy !== null &&
    game.drawOfferedBy !== playerColor;

  return (
    <div className="game-bg flex h-dvh w-full flex-col items-center justify-center overflow-hidden sm:p-4">
      {/* Mobile: edge-to-edge. Desktop: card */}
      <div className="flex w-full max-w-160 flex-col gap-2 py-2 sm:gap-3 sm:rounded-2xl sm:bg-zinc-900/70 sm:p-4 sm:shadow-2xl sm:ring-1 sm:ring-white/10 sm:backdrop-blur">
        {/* Top bar: connection status + moves (horizontally scrollable) */}
        <StatusBar isConnected={isConnected} moves={game.history} />

        {game.notice && (
          <div className="mx-3 rounded-lg bg-white/10 px-3 py-1.5 text-center text-xs font-medium text-zinc-200 sm:mx-0">
            {game.notice}
          </div>
        )}

        <GameHeader
          roomId={roomId}
          isConnected={isConnected}
          timeControl={game.timeControl}
          isSpectator={isSpectator}
          gameStatus={gameStatus}
          playerColor={playerColor}
          drawOfferedBy={game.drawOfferedBy}
          soundOn={soundOn}
          onToggleSound={toggleSound}
          onResign={game.resign}
          onOfferDraw={game.offerDraw}
          onLeave={game.backToLobby}
        />

        {opponentOfferedDraw && (
          <DrawOfferBar
            onAccept={() => game.respondDraw(true)}
            onDecline={() => game.respondDraw(false)}
          />
        )}

        <PlayerBar player={topPlayer} />

        <GameBoard
          roomId={roomId}
          fen={fen}
          isBlack={isBlack}
          gameStatus={gameStatus}
          squareStyles={game.squareStyles}
          pendingPromotion={game.pendingPromotion !== null}
          onDrop={game.onDrop}
          onSquareClick={game.onSquareClick}
          onSelectPromotion={game.selectPromotion}
          onCancelPromotion={game.cancelPromotion}
        >
          {gameStatus === "finished" && (
            <GameOverModal
              winner={game.winner}
              endReason={game.endReason}
              playerColor={playerColor}
              isSpectator={isSpectator}
              lobbyCountdown={game.lobbyCountdown}
              myRematch={game.myRematch}
              opponentRematch={game.opponentRematch}
              opponentLeft={game.opponentLeft}
              onRematch={game.requestRematch}
              onNewMatch={game.newMatch}
              onBackToLobby={game.backToLobby}
            />
          )}
        </GameBoard>

        <PlayerBar player={bottomPlayer} />
      </div>
    </div>
  );
};

export default Home;
