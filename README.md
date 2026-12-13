# ftbChess 0.2.0

React + Vite web client, Express/Socket.IO backend, Electron Windows desktop shell.

## Live website

Play ftbChess online: **https://ftb-chess.vercel.app/** — a free online chess platform with private 1v1 games and Stockfish practice.

## Run locally
Requires Node.js 20+.
```bash
npm install
npm run dev
```
Web: http://localhost:5173  
API health: http://localhost:3001/api/health

## Windows desktop development
```bash
npm run desktop:dev
```

## Build a Windows installer
On Windows (or a Windows build environment):
```bash
npm install
npm run dist
```
The installer is written to `release/`.

## Implemented in this MVP
- Register/login with bcrypt password hashing and JWT sessions
- Shared account model: web and desktop clients use the same API
- Player profile basics, ELO rating, wins/losses/draws
- Online private rooms with generated codes
- Realtime legal chess moves via Socket.IO
- Room chat and resignation
- ELO calculation and online match history after a completed game
- Leaderboard
- Friend requests, accept requests, friend list API and UI
- ftbCoin wallet, online match rewards, configurable tournament prizes and transaction history
- Persistent in-game market for avatars, profile frames, board themes, piece sets and victory effects
- ftb Pro and ftb Premium time-limited memberships; Pro profile photo uploads and Premium animated GIF avatars
- Server-synchronized inventory, equipped cosmetics and membership state across web and Electron clients
- Admin economy tools for reward settings, player balance adjustments, market catalog pricing and availability
- Local two-player chess
- Computer practice powered by Stockfish.js 19.0.2 WebAssembly (three selectable skill levels)
- Light/dark theme
- Electron desktop packaging configuration

## Still to build for the full product
- PostgreSQL production database and migrations
- Password reset email flow, email verification, account recovery
- Online matchmaking/quick pairing, reconnection and persistent rooms
- Tournament bracket automation and richer tie-break rules
- Puzzle library, daily tasks and achievement system
- Spectator mode and expanded game replay/analysis
- Chess clocks and additional time controls
- Abuse reporting, moderation tools, rate limiting, audit logs and production monitoring

## Data and deployment notes
The development backend stores data in `server/data/db.json`. This is intentionally simple for local development and must be replaced by PostgreSQL for a public multi-user service. Online rooms live in server memory and are lost if the backend restarts. Web and Windows accounts are shared only when both clients point to the same reachable deployed API.

Before public deployment:
1. Set a strong random `JWT_SECRET`.
2. Use HTTPS and restrict CORS to your real domains.
3. Add rate limiting and email verification/password recovery.
4. Move user and match data to PostgreSQL with backups.
5. Configure `VITE_API_URL` to the deployed API before building the web client.
6. Review privacy, security, and moderation requirements.

Copy `.env.example` and configure:
- `PORT` API port (default 3001)
- `JWT_SECRET` long random secret
- `FTB_DATA_DIR` writable local data folder
- `VITE_API_URL` API base URL for the web build

## Stockfish computer opponent

The computer opponent uses Stockfish.js 19.0.2 in a browser Web Worker with the lite, single-threaded WebAssembly build. During `npm install`, `scripts/copy-stockfish.mjs` copies the engine JavaScript, matching WASM file, and upstream license text into `public/stockfish/`. Vite then includes these static files in `dist/` for both Vercel and the Electron installer.

Difficulty profiles:
- Easy: Stockfish Skill Level 2, depth 9
- Medium: Skill Level 8, depth 13
- Hard: Skill Level 16, depth 17

The engine is GPL-3.0 licensed. See [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md) and the copied `public/stockfish/COPYING.txt` license file.

## Fast local chess coach

The coach uses the Stockfish engine already bundled with ftbChess. It runs locally in a Web Worker, requires no API key, paid service, language-model download, or account, and does not send board positions to a hosted AI service.

The preset actions calculate directly from the current position and return concise results: last-move review, best continuation, a defensive reply to threats, or a short principal-variation plan. These responses are chess-engine analysis, not free-form language-model conversation. Move-quality labels are approximate ftbChess estimates, not a claim of exact Chess.com classification parity.

The computer opponent also uses Stockfish.

## Captured piece scoring

Captured material is replayed from the SAN move history and scored as follows: pawn 1, knight 3, bishop 3, rook 5, queen 9. The board shows the user's and opponent's captured-piece totals and the material-point difference. Local two-player mode shows White and Black totals.
