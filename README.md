# Multiplayer Chess

A real-time multiplayer chess web application built with **React**, **TypeScript**, **Bun**, **Express**, and **Socket.IO**.

## Features

- **Game Modes**: Random online matchmaking (separate queues by time control) or private rooms via shareable room IDs.
- **Time Controls**: 5, 10, and 30-minute per-side chess clocks with server-side timeout enforcement.
- **Live Gameplay**: Move validation via `chess.js`, pawn promotion selection, captured pieces tracking, material advantage counter, and sound effects.
- **Match Controls**: Resign, offer/accept/decline draws, and post-game rematch system.
- **Reconnection & Spectating**: 30-second grace period on disconnect before auto-forfeit, plus spectator support for active rooms.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, shadcn/ui, `react-chessboard`, `chess.js`, `socket.io-client`
- **Backend**: Bun, Express 5, TypeScript, Socket.IO, `chess.js`

## Project Structure

```text
Chess/
├── backend/                # Bun + Express + Socket.IO server
│   ├── src/
│   │   ├── services/       # Room lifecycle, clocks, and game-over logic
│   │   ├── socket/         # Connection, lobby, and in-game event handlers
│   │   ├── config.ts       # Environment and time-control configuration
│   │   ├── index.ts        # Server entry point
│   │   ├── server.ts       # Express & Socket.IO setup
│   │   ├── store.ts        # In-memory rooms & matchmaking queues
│   │   └── types.ts        # Shared TypeScript types
│   ├── .env.example
│   └── package.json
└── frontend/               # React + Vite client
    ├── src/
    │   ├── components/ui/  # Reusable UI primitives
    │   ├── hooks/          # Game state, clock sync, and audio hooks
    │   ├── lib/            # Chess helpers, socket client, and sound utilities
    │   ├── pages/home/     # Lobby, chessboard, player bars, and modals
    │   ├── routes/         # App routing
    │   └── types/          # Client TypeScript types
    └── package.json
```

## Getting Started

### Prerequisites

- [Bun](https://bun.sh/) installed on your system.

### 1. Backend Setup

```bash
cd backend
bun install
cp .env.example .env
```

Update `backend/.env` if needed:

```env
FRONTEND_URL="http://localhost:5173"
PORT=4000
```

Start the backend development server:

```bash
bun run dev
```

### 2. Frontend Setup

Open a new terminal and run:

```bash
cd frontend
bun install
```

*(Optional)* Create `frontend/.env` to point to a custom backend URL (defaults to `http://localhost:4000`):

```env
VITE_API_URL="http://localhost:4000"
```

Start the frontend development server:

```bash
bun run dev
```

Open `http://localhost:5173` in your browser to play.
