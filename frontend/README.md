# Frontend

## Local Dev

From frontend root directory:

```bash
npm run dev
```

The frontend app is served on `localhost:5173`

Requests to `/api` are proxied to the backend on `localhost:3000`; see
`vite.config.mjs`

## Stat Card

The stat card generation feature on the profile page is done client-side.
It is drawn with the Canvas API on a canvas HTML element that is never
added to the DOM, using the data that has been already fetched to load
the profile page. The canvas is converted to an image blob and downloaded
through a temporary link of an anchor HTML element.

## Current Structure

```
frontend/
├── index.html -------------------------------- mounting point for app
├── jsconfig.json
├── nginx.conf
├── package.json ------------------------------ package.json
├── pnpm-lock.yaml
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
│   │   ├── Profile.jsx ----------------------- profile page; profile edits, career stats, csv export and stat card download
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
│       ├── statCard.mjs ---------------------- draws the stat card on a canvas and downloads it as a png
│       └── userCookie.mjs -------------------- user cookie parser
└── vite.config.mjs
```
