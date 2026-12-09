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
- Computer practice with a built-in alpha-beta search opponent (three selectable levels)
- Light/dark theme
- Electron desktop packaging configuration

## Still to build for the full product
- Stockfish integration (the current computer opponent is a built-in search engine, not Stockfish)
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
