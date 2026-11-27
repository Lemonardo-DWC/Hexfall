# Backend Structure

## Local Dev

From backend root directory:

```bash
npm run dev
```

backend app is served on `localhost:3000`

## Current Structure

```
backend/
├── Dockerfile
├── .dockerignore
└── src
    ├── app.mjs --------------------- backend app entry point
    ├── db      --------------------- database stuff for backend only; the 'internal' directory at project root holds the query scripts
    │   └── db.mjs
    ├── .env ------------------------ environment variables (needed for local dev only; root directory has a .env from which docker compose pulls environment variables from)
    ├── middleware ------------------ middleware for validation, sanitization, etc. (kinda like ETL for request contents)
    │   ├── auth -------------------- authentication/authorization middleware
    │   │   ├── credentials.mjs
    │   │   ├── session.mjs
    │   │   └── state.mjs
    │   ├── game -------------------- game actions middleware
    │   │   └── move.mjs
    │   └── profile ----------------- profile actions middleware
    │       ├── avatar.mjs
    │       └── fields.mjs
    ├── package.json ---------------- package.json
    ├── pnpm-lock.yaml
    ├── pnpm-workspace.yaml
    ├── README.md ------------------- this readme
    ├── routers --------------------- routers for endpoints, to avoid cluttering app.mjs
    │   ├── auth.mjs
    │   ├── game.mjs
    │   └── profile.mjs
    └── util ------------------------ utility files
        ├── db.mjs ------------------ contains objects to extract database rows into, for client use
        ├── files.mjs --------------- file operation wrappers
        ├── logger.mjs -------------- logging utilities (server-side diagnostics)
        ├── paths.mjs --------------- constants for directories, paths
        ├── sessions.mjs ------------ session management utilities (for auth)
        ├── timeFormatter.mjs ------- time formatting helpers
        └── url.mjs ----------------- url operation helpers
```
