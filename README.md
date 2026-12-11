# ftbChess 0.2.0

React + Vite web client, Express/Socket.IO backend, Electron Windows desktop shell.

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
- Local two-player chess
- Computer practice powered by Stockfish.js 19.0.2 WebAssembly (three selectable skill levels)
- Light/dark theme
- Electron desktop packaging configuration

## Still to build for the full product
- PostgreSQL production database and migrations
- Password reset email flow, email verification, account recovery
- Online matchmaking/quick pairing, reconnection and persistent rooms
- Tournament brackets, puzzle library, daily tasks and achievement system
- Full profile customization, avatar uploads, spectator mode, game replay/analysis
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

## Free local AI chess coach

The in-game chat uses the open-source Qwen2.5-0.5B-Instruct model locally in the player's browser through WebLLM and WebGPU. It does not call a paid hosted AI API and does not require an API key or ftbChess account. On first use, the browser downloads the model and caches it on the device. A WebGPU-compatible browser and supported GPU are required.

Move feedback and position evaluation use Stockfish directly, rather than waiting for a language model to generate a paragraph after every move. The coach shows a fast engine evaluation, a principal continuation, and an approximate move-quality label based on the change in evaluation. These labels are ftbChess estimates and are not a claim of exact Chess.com classification parity. User chat uses streamed output so text appears as it is generated.

The computer opponent remains Stockfish. The local language model handles natural-language questions; Stockfish handles chess calculation and move selection.

## Captured piece scoring

Captured material is replayed from the SAN move history and scored as follows: pawn 1, knight 3, bishop 3, rook 5, queen 9. The board shows the user's and opponent's captured-piece totals and the material-point difference. Local two-player mode shows White and Black totals.
