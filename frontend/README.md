# Frontend

## Local Dev

From frontend root directory:

```bash
npm run dev
```

The frontend app is served on `localhost:5173`

Requests to `/api` are proxied to the backend on `localhost:3000`; see
`vite.config.mjs`

## Current Structure

```
frontend/
├── index.html -------------------------------- mounting point for app
├── jsconfig.json
├── nginx.conf
├── package.json ------------------------------ package.json
├── pnpm-lock.yaml
├── prev_index.html
├── public ------------------------------------ static files, are routed from root url
│   ├── credits.html -------------------------- credits (https://cscc09f26-project-group-3.amazingcloud.space/credits.html)
│   └── images
│       └── default-avatar.png
├── src
│   ├── api ----------------------------------- network request functions
│   │   ├── auth.mjs -------------------------- login, register, logout, session, discord oauth
│   │   ├── game.mjs -------------------------- today's game, move submission, archive, game details
│   │   ├── profile.mjs ----------------------- own profile, profile edits, avatar upload
│   │   ├── request.mjs ----------------------- network request wrappers (axios and fetch)
│   │   └── views.mjs ------------------------- leaderboard and player stats
│   ├── App.jsx ------------------------------- app entry point; welcome page before login, pages after
│   ├── component ----------------------------- components
│   │   ├── auth ------------------------------ auth components
│   │   │   ├── AuthState.jsx
│   │   │   ├── DiscordRegisterOverlay.jsx
│   │   │   └── LoginOverlay.jsx
│   │   ├── Game.jsx -------------------------- game page; hex map and move submission
│   │   ├── GameReplay.jsx -------------------- replay of a resolved game on the hex map
│   │   ├── GameResults.jsx ------------------- results and standings of a resolved game
│   │   ├── HexMap.jsx ------------------------ hex map rendering
│   │   ├── Leaderboard.jsx ------------------- weekly leaderboard page
│   │   ├── NavHeader.jsx --------------------- navigation header
│   │   ├── Profile.jsx ----------------------- profile page; profile edits and career stats
│   │   └── ResultHistory.jsx ----------------- result history page; paged game archive
│   ├── context ------------------------------- context providers
│   │   ├── NotifierContext.jsx --------------- for notifying users of errors and messages
│   │   └── UserContext.jsx ------------------- for managing and fetching user auth state
│   ├── main.jsx ------------------------------ mounts the app, and wraps it with context providers
│   ├── styles -------------------------------- stylesheets
│   │   ├── history.css
│   │   ├── hexmap.css
│   │   ├── leaderboard.css
│   │   ├── navigation.css
│   │   ├── profile.css
│   │   ├── replay.css
│   │   ├── style.css ------------------------- global stylesheet
│   │   └── welcome.css
│   └── util ---------------------------------- utility functions
│       ├── Overlay.jsx ----------------------- helper to create overlays (semi-transparent layers to hold card elements)
│       └── userCookie.mjs -------------------- user cookie parser
└── vite.config.mjs
```
