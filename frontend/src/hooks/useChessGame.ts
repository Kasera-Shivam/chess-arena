import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Chess, type Square } from "chess.js";
import { socket } from "@/lib/socket";
import {
  CAPTURE_RING_STYLE,
  CHECK_SQUARE_STYLE,
  LAST_MOVE_STYLE,
  AUTO_LOBBY_SECONDS,
  DEFAULT_TIME_CONTROL,
  MOVE_DOT_STYLE,
  SELECTED_SQUARE_STYLE,
  getCheckSquare,
  getPlayerId,
} from "@/lib/chess";
import { playMoveSound, playSound, type SoundName } from "@/lib/sounds";
import { useGameClock } from "@/hooks/useGameClock";
import type {
  Color,
  GameStatus,
  PlayerColor,
  RoomState,
} from "@/types/chess";

type SquareStyles = Record<string, React.CSSProperties>;

interface ApplyOptions {
  /** Apply the state even if its moveCount is older */
  force?: boolean;
  /** Play sounds for the opponent's move / game over */
  announce?: boolean;
}

export function useChessGame() {
  const playerId = useRef(getPlayerId()).current;
  const gameRef = useRef(new Chess());
  const moveCountRef = useRef(0);
  const statusRef = useRef<GameStatus>("waiting");
  const playerColorRef = useRef<PlayerColor>("w");

  // Lobby
  const [roomId, setRoomId] = useState<string | null>(null);
  const [isSearchingMatch, setIsSearchingMatch] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Connectivity
  const [isConnected, setIsConnected] = useState<boolean>(socket.connected);

  // Game
  const [fen, setFen] = useState(gameRef.current.fen());
  const [turn, setTurn] = useState<Color>("w");
  const [playerColor, setPlayerColorState] = useState<PlayerColor>("w");
  const [gameStatus, setGameStatus] = useState<GameStatus>("waiting");
  const [winner, setWinner] = useState<Color | "draw" | undefined>();
  const [endReason, setEndReason] = useState<string | undefined>();
  const [history, setHistory] = useState<string[]>([]);
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(
    null,
  );
  const [drawOfferedBy, setDrawOfferedBy] = useState<Color | null>(null);

  // Rematch + auto-return to lobby after the game ends
  const [timeControl, setTimeControl] = useState(DEFAULT_TIME_CONTROL);
  const [rematchBy, setRematchBy] = useState<Color[]>([]);
  const [opponentLeft, setOpponentLeft] = useState(false);
  const [lobbyCountdown, setLobbyCountdown] = useState<number | null>(null);

  // Online status + 30s grace countdown
  const [whiteOnline, setWhiteOnline] = useState(true);
  const [blackOnline, setBlackOnline] = useState(true);
  const [disconnectCountdown, setDisconnectCountdown] = useState<number | null>(
    null,
  );

  // Move selection / promotion
  const [moveFrom, setMoveFrom] = useState<Square | null>(null);
  const [optionSquares, setOptionSquares] = useState<SquareStyles>({});
  const [pendingPromotion, setPendingPromotion] = useState<{
    from: Square;
    to: Square;
  } | null>(null);

  const { clock, syncClock, commitOwnMove } = useGameClock();

  const isSpectator = playerColor === "spectator";
  const isBlack = playerColor === "b";

  const setPlayerColor = useCallback((color: PlayerColor) => {
    playerColorRef.current = color;
    setPlayerColorState(color);
  }, []);

  // ------------------------------------------
  // A. SERVER STATE SYNC
  // ------------------------------------------
  const applyRoomState = useCallback(
    (state: RoomState, { force = false, announce = false }: ApplyOptions = {}) => {
      if (
        !force &&
        state.status === "playing" &&
        typeof state.moveCount === "number" &&
        state.moveCount < moveCountRef.current
      ) {
        return;
      }

      const prevCount = moveCountRef.current;
      const prevStatus = statusRef.current;

      moveCountRef.current = state.moveCount;
      statusRef.current = state.status;

      gameRef.current.load(state.fen);
      setFen(state.fen);
      setTurn(state.turn);
      setGameStatus(state.status);
      setWinner(state.winner);
      setEndReason(state.endReason);
      setHistory(state.history ?? []);
      setLastMove(
        state.lastMove
          ? { from: state.lastMove.from, to: state.lastMove.to }
          : null,
      );
      setDrawOfferedBy(state.drawOfferedBy ?? null);
      setRematchBy(state.rematchBy ?? []);
      if (state.timeControl) setTimeControl(state.timeControl);
      setMoveFrom(null);
      setOptionSquares({});

      if (state.playersConnected) {
        setWhiteOnline(state.playersConnected.white);
        setBlackOnline(state.playersConnected.black);
      }

      syncClock(state.whiteTime, state.blackTime);

      // ---- Sounds ----
      if (
        state.status === "playing" &&
        state.moveCount === 0 &&
        prevStatus !== "playing"
      ) {
        playSound("start");
      }

      const opponentMoved =
        announce && state.moveCount > prevCount && Boolean(state.lastMove);
      if (opponentMoved && state.lastMove) {
        playMoveSound(state.lastMove.san);
      }

      if (announce && state.status === "finished" && prevStatus !== "finished") {
        const color = playerColorRef.current;
        let sound: SoundName = "draw";
        if (state.winner && state.winner !== "draw" && color !== "spectator") {
          sound = state.winner === color ? "win" : "lose";
        }
        setTimeout(() => playSound(sound), opponentMoved ? 350 : 0);
      }
    },
    [syncClock],
  );

  // ------------------------------------------
  // B. SOCKET LISTENERS + SELF-RECONNECT + PING
  // ------------------------------------------
  useEffect(() => {
    function rejoinUrlRoomIfPresent() {
      const urlRoom = new URLSearchParams(window.location.search).get("room");
      if (urlRoom) socket.emit("join_room", { roomId: urlRoom, playerId });
    }

    function handleConnect() {
      setIsConnected(true);
      rejoinUrlRoomIfPresent();
    }

    function handleDisconnect() {
      setIsConnected(false);
    }

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);

    socket.on(
      "room_created",
      ({
        roomId: newId,
        color,
        state,
      }: {
        roomId: string;
        color: Color;
        state: RoomState;
      }) => {
        moveCountRef.current = 0;
        setRoomId(newId);
        setPlayerColor(color);
        setWhiteOnline(true);
        setBlackOnline(false);
        setDisconnectCountdown(null);
        setOpponentLeft(false);
        applyRoomState(state, { force: true });
        window.history.replaceState(null, "", `?room=${newId}`);
      },
    );

    socket.on(
      "init_game",
      ({ color, state }: { color: PlayerColor; state: RoomState }) => {
        setRoomId(state.roomId);
        setPlayerColor(color);
        setIsSearchingMatch(false);
        applyRoomState(state, { force: true });

        if (state.playersConnected) {
          const oppConnected =
            color === "b"
              ? state.playersConnected.white
              : state.playersConnected.black;
          if (oppConnected) setDisconnectCountdown(null);
        }
      },
    );

    socket.on("waiting_for_match", () => setIsSearchingMatch(true));

    socket.on(
      "match_found",
      ({
        roomId: newId,
        color,
        state,
      }: {
        roomId: string;
        color: Color;
        state: RoomState;
      }) => {
        moveCountRef.current = 0;
        setIsSearchingMatch(false);
        setRoomId(newId);
        setPlayerColor(color);
        setWhiteOnline(true);
        setBlackOnline(true);
        setDisconnectCountdown(null);
        setOpponentLeft(false);
        applyRoomState(state, { force: true });
        window.history.replaceState(null, "", `?room=${newId}`);
      },
    );

    socket.on("room_updated", (state: RoomState) =>
      applyRoomState(state, { announce: true }),
    );
    socket.on("board_updated", (state: RoomState) =>
      applyRoomState(state, { announce: true }),
    );

    socket.on(
      "opponent_status",
      ({
        color,
        online,
        graceSeconds,
      }: {
        color?: Color;
        online: boolean;
        graceSeconds?: number;
      }) => {
        if (color === "w") setWhiteOnline(online);
        else if (color === "b") setBlackOnline(online);
        setDisconnectCountdown(online ? null : (graceSeconds ?? 30));
      },
    );

    socket.on("game_over", (state: RoomState) => {
      setDisconnectCountdown(null);
      applyRoomState(state, { force: true, announce: true });
    });

    socket.on("draw_update", ({ drawOfferedBy: by }: { drawOfferedBy: Color | null }) => {
      setDrawOfferedBy(by);
      const me = playerColorRef.current;
      if (by && me !== "spectator" && by !== me) playSound("notify");
    });

    socket.on("draw_declined", () => setNotice("Opponent declined your draw offer"));

    socket.on("rematch_update", ({ rematchBy: by }: { rematchBy: Color[] }) => {
      setRematchBy(by);
      const me = playerColorRef.current;
      if (me !== "spectator" && by.some((c) => c !== me)) playSound("notify");
    });

    socket.on("rematch_unavailable", () => setOpponentLeft(true));
    socket.on("opponent_left", () => setOpponentLeft(true));
    socket.on("opponent_returned", () => setOpponentLeft(false));

    socket.on(
      "rematch_started",
      ({ color, state }: { color: PlayerColor; state: RoomState }) => {
        moveCountRef.current = 0;
        setPlayerColor(color);
        setOpponentLeft(false);
        setWhiteOnline(true);
        setBlackOnline(true);
        setDisconnectCountdown(null);
        applyRoomState(state, { force: true });
      },
    );

    socket.on("error_message", (msg: string) => {
      setErrorMsg(msg);
      setRoomId(null);
      window.history.replaceState(null, "", window.location.pathname);
    });

    if (socket.connected) handleConnect();

    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      for (const evt of [
        "room_created",
        "init_game",
        "waiting_for_match",
        "match_found",
        "room_updated",
        "board_updated",
        "opponent_status",
        "game_over",
        "draw_update",
        "draw_declined",
        "rematch_update",
        "rematch_unavailable",
        "opponent_left",
        "opponent_returned",
        "rematch_started",
        "error_message",
      ]) {
        socket.off(evt);
      }
    };
  }, [playerId, applyRoomState, setPlayerColor]);

  // Hide the notice after 3 seconds
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 3000);
    return () => clearTimeout(t);
  }, [notice]);

  // ------------------------------------------
  // B2. AUTO RETURN TO LOBBY (10s after the game ends)
  // ------------------------------------------
  const backToLobbyRef = useRef<() => void>(() => {});
  useEffect(() => {
    backToLobbyRef.current = backToLobby;
  });

  useEffect(() => {
    if (gameStatus !== "finished") {
      setLobbyCountdown(null);
      return;
    }
    setLobbyCountdown(AUTO_LOBBY_SECONDS);
    const id = setInterval(() => {
      setLobbyCountdown((prev) => (prev === null ? null : Math.max(0, prev - 1)));
    }, 1000);
    return () => clearInterval(id);
  }, [gameStatus]);

  useEffect(() => {
    if (lobbyCountdown === 0) backToLobbyRef.current();
  }, [lobbyCountdown]);

  // ------------------------------------------
  // C. OPPONENT OFFLINE 30s COUNTDOWN
  // ------------------------------------------
  const isOppOnlineForPlayer = isBlack ? whiteOnline : blackOnline;

  useEffect(() => {
    if (
      isSpectator ||
      isOppOnlineForPlayer ||
      gameStatus !== "playing" ||
      disconnectCountdown === null
    ) {
      return;
    }

    const timer = setInterval(() => {
      setDisconnectCountdown((prev) => (prev !== null && prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [isSpectator, isOppOnlineForPlayer, gameStatus, disconnectCountdown]);

  // ------------------------------------------
  // E. LOBBY ACTIONS
  // ------------------------------------------
  function createRoom(minutes: number) {
    setErrorMsg(null);
    socket.emit("create_room", { playerId, minutes });
  }

  function joinRoom(code: string) {
    const cleaned = code.trim();
    if (!cleaned) return;
    setErrorMsg(null);
    moveCountRef.current = 0;
    window.history.replaceState(null, "", `?room=${cleaned}`);
    socket.emit("join_room", { roomId: cleaned, playerId });
  }

  function findRandomMatch(minutes: number) {
    setErrorMsg(null);
    socket.emit("find_random_match", { playerId, minutes });
  }

  function cancelMatchmaking() {
    socket.emit("cancel_matchmaking");
    setIsSearchingMatch(false);
  }

  function backToLobby() {
    if (roomId) socket.emit("leave_room", { roomId, playerId });
    moveCountRef.current = 0;
    statusRef.current = "waiting";
    setRoomId(null);
    setGameStatus("waiting");
    setWinner(undefined);
    setEndReason(undefined);
    setWhiteOnline(true);
    setBlackOnline(true);
    setDisconnectCountdown(null);
    setHistory([]);
    setLastMove(null);
    setDrawOfferedBy(null);
    setRematchBy([]);
    setOpponentLeft(false);
    setMoveFrom(null);
    setOptionSquares({});
    gameRef.current = new Chess();
    setFen(gameRef.current.fen());
    setTurn("w");
    window.history.replaceState(null, "", window.location.pathname);
  }

  /** Leave the finished game and immediately look for a new random opponent */
  function newMatch() {
    const minutes = timeControl;
    backToLobby();
    findRandomMatch(minutes);
  }

  function requestRematch() {
    socket.emit("request_rematch", { roomId, playerId });
  }

  // ------------------------------------------
  // F. GAME ACTIONS
  // ------------------------------------------
  function resign() {
    socket.emit("resign_game", { roomId, playerId });
  }

  function offerDraw() {
    socket.emit("offer_draw", { roomId, playerId });
  }

  function respondDraw(accept: boolean) {
    socket.emit("respond_draw", { roomId, playerId, accept });
    if (!accept) setDrawOfferedBy(null);
  }

  function getMoveOptions(square: Square) {
    if (gameStatus !== "playing" || !isConnected || isSpectator) return false;
    const piece = gameRef.current.get(square);

    if (!piece || piece.color !== playerColor) {
      setOptionSquares({});
      return false;
    }

    const moves = gameRef.current.moves({ square, verbose: true });
    if (moves.length === 0) {
      setOptionSquares({});
      return false;
    }

    const next: SquareStyles = {};
    moves.forEach((move) => {
      next[move.to] = move.captured ? CAPTURE_RING_STYLE : MOVE_DOT_STYLE;
    });
    next[square] = SELECTED_SQUARE_STYLE;
    setOptionSquares(next);
    return true;
  }

  /** Apply the move on the local board, update the UI and send it to the server */
  function playLocalMove(from: Square, to: Square, promotion?: "q" | "r" | "b" | "n") {
    if (!roomId) return false;

    try {
      const move = gameRef.current.move({ from, to, promotion });
      if (!move) return false;

      commitOwnMove(move.color);

      moveCountRef.current += 1;
      setFen(gameRef.current.fen());
      setTurn(gameRef.current.turn());
      setHistory((h) => [...h, move.san]);
      setLastMove({ from: move.from, to: move.to });
      setDrawOfferedBy(null);
      setMoveFrom(null);
      setOptionSquares({});
      playMoveSound(move.san);

      socket.emit("make_move", { roomId, playerId, from, to, promotion });
      return true;
    } catch {
      return false;
    }
  }

  function executeMove(from: Square, to: Square): boolean {
    if (
      !isConnected ||
      gameStatus !== "playing" ||
      isSpectator ||
      turn !== playerColor ||
      !roomId
    ) {
      return false;
    }

    const piece = gameRef.current.get(from);
    if (!piece || piece.color !== playerColor) return false;

    const isPromotion =
      piece.type === "p" &&
      ((piece.color === "w" && to[1] === "8") ||
        (piece.color === "b" && to[1] === "1"));

    if (isPromotion) {
      const validMoves = gameRef.current.moves({ square: from, verbose: true });
      if (validMoves.some((m) => m.to === to)) {
        setPendingPromotion({ from, to });
        return true;
      }
      return false;
    }

    return playLocalMove(from, to);
  }

  function selectPromotion(piece: "q" | "r" | "b" | "n") {
    if (!pendingPromotion || !roomId || !isConnected || isSpectator) return;

    playLocalMove(pendingPromotion.from, pendingPromotion.to, piece);
    setPendingPromotion(null);
    setMoveFrom(null);
    setOptionSquares({});
  }

  function cancelPromotion() {
    setPendingPromotion(null);
  }

  function onSquareClick({ square }: { square: string }) {
    if (pendingPromotion || !isConnected || isSpectator) return;
    const sq = square as Square;

    if (moveFrom) {
      const moved = executeMove(moveFrom, sq);
      if (moved) return;
    }

    const hasOptions = getMoveOptions(sq);
    setMoveFrom(hasOptions ? sq : null);
  }

  function onDrop({
    sourceSquare,
    targetSquare,
  }: {
    sourceSquare: string;
    targetSquare: string | null;
  }) {
    if (!targetSquare || pendingPromotion || !isConnected || isSpectator) {
      return false;
    }
    return executeMove(sourceSquare as Square, targetSquare as Square);
  }

  // ------------------------------------------
  // G. BOARD HIGHLIGHTS: last move + check (red) + move dots
  // ------------------------------------------
  const checkSquare = useMemo(() => getCheckSquare(fen), [fen]);

  const squareStyles = useMemo<SquareStyles>(() => {
    const styles: SquareStyles = {};
    if (lastMove) {
      styles[lastMove.from] = LAST_MOVE_STYLE;
      styles[lastMove.to] = LAST_MOVE_STYLE;
    }
    if (checkSquare) styles[checkSquare] = CHECK_SQUARE_STYLE;
    return { ...styles, ...optionSquares };
  }, [lastMove, checkSquare, optionSquares]);

  return {
    // identity / connection
    playerId,
    isConnected,
    // lobby
    roomId,
    isSearchingMatch,
    errorMsg,
    notice,
    // game state
    fen,
    turn,
    playerColor,
    isSpectator,
    isBlack,
    gameStatus,
    winner,
    endReason,
    history,
    drawOfferedBy,
    myRematch: rematchBy.some((c) => c === playerColor),
    opponentRematch: rematchBy.some((c) => c !== playerColor),
    opponentLeft,
    lobbyCountdown,
    timeControl,
    clock,
    whiteOnline,
    blackOnline,
    disconnectCountdown,
    pendingPromotion,
    squareStyles,
    // actions
    createRoom,
    joinRoom,
    findRandomMatch,
    cancelMatchmaking,
    backToLobby,
    newMatch,
    requestRematch,
    resign,
    offerDraw,
    respondDraw,
    selectPromotion,
    cancelPromotion,
    onSquareClick,
    onDrop,
  };
}
