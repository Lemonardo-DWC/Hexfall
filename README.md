# Project Name

## TEMP (for dev reference; update as we iterate)

### Developing Locally

Local dev runs the database, backend app, frontend app separately
in different terminal sessions:

```bash
# from root (database container)
docker compose up -d db

# from root (database client to interact with database; can also use another client, just connect to it on port 5432 from your host machine, credentials are in the .env file mentioned below)
docker compose exec db psql -U admin -d hexfall_db

# from backend/src (backend app)
npm run dev

# from frontend (frontend app)
npm run dev
```

### Url Paths (IMPORTANT)

in production, nginx routes requests starting with `/api` to backend, and all others
to frontend

in local development (running frontend with 'npm run dev'), vite has been configured
to route paths starting with `/api` to `localhost:3000`

regarding url paths for local dev:

The following lines should be this in `.env` for local development:

```
FRONTEND_URL="http://localhost:5173"
BACKEND_URL="http://localhost:3000"

DISCORD_OAUTH_URL="https://discord.com/oauth2/authorize?client_id=1570597951154421913&response_type=code&redirect_uri=http%3A%2F%2Flocalhost%3A3000%2Fapi%2Fauth%2Fredirect%2Fdiscord%2Foauth&scope=identify&prompt=consent"
```

and this for production:

```
FRONTEND_URL="https://cscc09f26-project-group-3.amazingcloud.space"
BACKEND_URL="https://cscc09f26-project-group-3.amazingcloud.space"

DISCORD_OAUTH_URL="https://discord.com/oauth2/authorize?client_id=1570597951154421913&response_type=code&redirect_uri=https%3A%2F%2Fcscc09f26-project-group-3.amazingcloud.space%2Fapi%2Fauth%2Fredirect%2Fdiscord%2Foauth&scope=identify&prompt=consent"
```

### Environment Variables

a local repository on the project VM has been set up: `~/hexfall-env/`

> [!important]
> do not add a remote to the repository

it contains a `README.md` on where to include it for each described situation,
and a `.env` file to copy to your local machine for local development

### Backend

There is a `README.md` in `/backend/src/` describing the project structure of the backend

### Overall Project Structure

```
.
├── .dockerignore
├── .env
├── PROPOSAL.md
├── README.md
├── SSH_KEYS
├── docker-compose.yml
├── backend
│   ├── .dockerignore
│   ├── Dockerfile
│   └── src
│       ├── README.md
│       ├── app.mjs
│       ├── db
│       │   └── db.mjs
│       ├── middleware
│       │   └── auth
│       │       └── credentials.mjs
│       ├── package.json
│       ├── pnpm-lock.yaml
│       ├── pnpm-workspace.yaml
│       ├── routers
│       │   └── auth.mjs
│       └── util
│           ├── logger.mjs
│           └── sessions.mjs
├── frontend
│   ├── dist
│   │   ├── assets
│   │   │   ├── index-8ZE7nB5g.js
│   │   │   └── index-BtavkcrO.css
│   │   ├── credits.html
│   │   └── index.html
│   ├── index.html
│   ├── nginx.conf
│   ├── package.json
│   ├── pnpm-lock.yaml
│   ├── public
│   │   └── credits.html
│   ├── src
│   │   ├── api
│   │   │   ├── auth.mjs
│   │   │   └── request.mjs
│   │   ├── auth.mjs
│   │   ├── context
│   │   │   └── userState.mjs
│   │   ├── discord_oauth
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
│   └── vite.config.mjs
└── internal
    └── db
        ├── 01_schema.sql
        ├── 02_views.sql
        ├── 03_seed_modifiers.sql
        └── schema.md
```

## Links

> Provide the link to your deployed application. Please make sure the link works.
- Deployed URL: [link](https://cscc09f26-project-group-3.amazingcloud.space)

> Provide the link to your youtube video. Please make sure the link works.
- Video URL: 

## Project Description

> Provide a detailed description of your app

Wordle-vibes game, where players performs daily actions. Each game lasts for a fixed period (a week).
Games resolve at the end of each period, aggregating stats and updating a leaderboard and player stats.
A Discord bot (WIP) is available to be invited to servers for users to access the game through Discord.

## Development

> Leaving deployment aside, explain how the app is built. Please describe the overall code design and be specific about the programming languages, framework, libraries and third-party api that you have used.

Backend: nodejs, express, postgres
Frontend: javascript, vite

Backend structure:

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
    │   └── auth
    │       └── credentials.mjs
    ├── package.json ---------------- package.json
    ├── pnpm-lock.yaml
    ├── pnpm-workspace.yaml
    ├── routers --------------------- routers for endpoints, to avoid cluttering app.mjs
    │   └── auth.mjs
    └── util ------------------------ utility files
        ├── logger.mjs -------------- logging utilities (server-side diagnostics)
        └── sessions.mjs ------------ session management utilities (for auth)
```

frontend structure:

```
frontend/
├── dist ---------------------------- build files
│   ├── assets
│   │   ├── index-8ZE7nB5g.js
│   │   └── index-BtavkcrO.css
│   ├── credits.html
│   └── index.html
├── index.html ---------------------- vite entry point
├── nginx.conf ---------------------- reverse proxy config
├── package.json -------------------- package.json
├── pnpm-lock.yaml
├── public -------------------------- static files
│   └── credits.html
├── src ----------------------------- source files
│   ├── api ------------------------- api files (network requests)
│   │   ├── auth.mjs
│   │   └── request.mjs
│   ├── auth.mjs -------------------- auth ui controller
│   ├── context --------------------- global app states
│   │   └── userState.mjs
│   ├── discord_oauth --------------- empty directory (why is it here lol)
│   ├── hexmap.css
│   ├── hexmap.mjs ------------------ hexmap ui controller
│   ├── leaderboard.css
│   ├── leaderboard.mjs ------------- leaderboard ui controller
│   ├── main.mjs -------------------- app entry point (js)
│   ├── profile.css
│   ├── profile.mjs ----------------- profile ui controller
│   ├── style.css ------------------- global stylesheet
│   └── util ------------------------ utilities
│       ├── notifier.mjs
│       ├── overlay.mjs
│       └── userCookie.mjs
└── vite.config.mjs ----------------- vite configs
```

## Deployment

> Explain how you have deployed your application.

Reverse proxy using nginx in front of other services (frontend, backend) - routing
to the appropriate app based on path (`/api` routes to backend; frontend otherwise),
and acme-companion for automatic certificate management; certificates are signed by Lets Encrypt.

The course-provisioned VM is the host machine right now.

## Challenges

>What is the top 3 most challenging things that you have learned/developed for you app? Please restrict your answer to only three items. 

1. Discord OAuth
2.
3.

## Contributions

> Describe the contribution of each team member to the project. Please provide the full name of each team member (but no student number).

Le Xu:

- Docker setup (docker-compose.yml, Dockerfile)
- Deployment setup (ci, reverse proxy, certificate manager)
- Initial DB setup
- End-to-End authentication (local authentication, OAuth, routes, middleware, frontend, backend)
- Backend Utilities
- Frontend Utilities

## One more thing? 

> Any additional comment you want to share with the course staff
