# Chess Backend

Bun + Express + Socket.IO + chess.js

## Setup

```bash
bun install
cp .env.example .env   # FRONTEND_URL set this to your frontend URL
bun run dev
```

## Folder structure

```
src/
├── index.ts               # entry point
├── config.ts              # env + constants
├── server.ts              # express + http + socket.io instance
├── store.ts               # in-memory rooms + matchmaking queue
├── types.ts
├── services/
│   └── roomService.ts     # room create/cleanup, clock, game-over logic, room state
└── socket/
    ├── index.ts           # registers all handlers
    ├── connection.ts      # ping, disconnect + 30s grace timer
    ├── lobby.ts           # create/join room, random matchmaking
    └── game.ts            # make_move, resign, draw offer, rematch, leave_room

Time controls (5 / 10 / 30 min) are set per room via `create_room` / `find_random_match` (`minutes`). Random matchmaking has a separate queue per time control.
```
