# Frontend

## Local Dev

From frontend root directory:

```bash
npm run dev
```

The frontend app is served on `localhost:5173`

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
│   └── credits.html -------------------------- credits (https://example-url/credits.html
├── src
│   ├── api ----------------------------------- network request functions
│   │   ├── auth.mjs -------------------------- auth
│   │   └── request.mjs ----------------------- provides network request wrapper function
│   ├── App.jsx ------------------------------- app entry point
│   ├── component ----------------------------- components
│   │   ├── auth ------------------------------ auth components
│   │   │   ├── AuthState.jsx
│   │   │   ├── DiscordRegisterOverlay.jsx
│   │   │   └── LoginOverlay.jsx
│   │   └── NavHeader.jsx
│   ├── context ------------------------------- context providers
│   │   ├── NotifierContext.jsx --------------- for notifying users of errors
│   │   └── UserContext.jsx ------------------- for managing and fetching user auth state
│   ├── main.jsx ------------------------------ mounts the app, and wraps the app with context providers
│   ├── temp ---------------------------------- js files before porting react; should clear after the full port
│   │   ├── auth.mjs
│   │   ├── context
│   │   │   └── userState.mjs
│   │   ├── hexmap.css
│   │   ├── hexmap.mjs
│   │   ├── leaderboard.css
│   │   ├── leaderboard.mjs
│   │   ├── main.mjs
│   │   ├── profile.css
│   │   ├── profile.mjs
│   │   ├── style.css
│   │   └── util
│   │       ├── notifier.mjs
│   │       ├── overlay.mjs
│   │       └── userCookie.mjs
│   └── util ---------------------------------- utility functions
│       ├── Overlay.jsx ----------------------- helper to create overlays (semi-transparent layers to hold card elements)
│       └── userCookie.mjs -------------------- user cookie parser
└── vite.config.mjs
```
