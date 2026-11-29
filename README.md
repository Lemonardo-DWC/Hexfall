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
DISCORD_BIND_URL="https://discord.com/oauth2/authorize?client_id=1570597951154421913&response_type=code&redirect_uri=http%3A%2F%2Flocalhost%3A3000%2Fapi%2Fauth%2Fredirect%2Fdiscord%2Fbind_account&scope=identify&prompt=consent"
```

and this for production:

```
FRONTEND_URL="https://cscc09f26-project-group-3.amazingcloud.space"
BACKEND_URL="https://cscc09f26-project-group-3.amazingcloud.space"

DISCORD_OAUTH_URL="https://discord.com/oauth2/authorize?client_id=1570597951154421913&response_type=code&redirect_uri=https%3A%2F%2Fcscc09f26-project-group-3.amazingcloud.space%2Fapi%2Fauth%2Fredirect%2Fdiscord%2Foauth&scope=identify&prompt=consent"
DISCORD_BIND_URL="https://discord.com/oauth2/authorize?client_id=1570597951154421913&response_type=code&redirect_uri=https%3A%2F%2Fcscc09f26-project-group-3.amazingcloud.space%2Fapi%2Fauth%2Fredirect%2Fdiscord%2Fbind_account&scope=identify&prompt=consent"
```

### Environment Variables

a local repository on the project VM has been set up: `~/hexfall-env/`

> [!important]
> do not add a remote to the repository

it contains a `README.md` on where to include it for each described situation,
and a `.env` file to copy to your local machine for local development

### Project Structure

Structure and local dev notes for each app are in their respective directories

- `backend/src/README.md`
- `frontend/README.md`

### Overall Project Structure

```
.
├── .dockerignore
├── .env
├── .github
│   └── workflows
│       └── deploy.yml
├── .gitignore
├── PROPOSAL.md
├── README.md
├── SSH_KEYS
├── docker-compose.yml
├── backend/...           (see 'backend/src/README.md')
├── frontend/...          (see 'backend/src/README.md')
└── internal
    ├── db
    │   ├── 01_schema.sql
    │   ├── 02_views.sql
    │   ├── 03_seed_modifiers.sql
    │   ├── 04_connect_pg_simple.sql
    │   └── schema.md
    └── ops
        └── crontab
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

Backend is built with Node.js, Express, PostgreSQL. Libraries used are:

- postgres
- express-session
- connect-pg-simple
- bcrypt
- express-validator
- multer
- axios
- dotenv

Frontend is built with JS, React, Vite. Libraries used are:

- axios
- react-router

Third-party API:

- Discord (OAuth2, Discord Bot)

Game resolution:

A cron job runs a script (`backend/src/jobs/resolve.mjs`) every hour, resolving
games past their cutoff time, freezes final ranks for past weeks, and creates
upcoming games.

Scoring is a function with no database access so it can be tested on mock data.

The job is safe to run any number of times; it skips finished work to avoid
double counting, and backfills when necessary.

## Deployment

> Explain how you have deployed your application.

Reverse proxy using nginx in front of other services (frontend, backend) - routing
to the appropriate app based on path (`/api` routes to backend; frontend otherwise),
and acme-companion for automatic certificate management; certificates are signed by Lets Encrypt.

The course-provisioned VM is the host machine right now.

CI pipeline:

- PRs run a syntax check on the backend, and builds the frontend
- Pushes to main run the same check and build, rsyncs the repo with the built frontend
  to the VM, creates a symbolic link in the project root directory to the `.env` file stored in a
  separate directory on the VM, and runs `docker compose up -d --build`

Scheduled jobs:

- cron on the VM runs an hourly resolution job (`internal/ops/crontab`), as a one-off
  container on the backend image (`docker compose run --rm`)
- `flock` is used to prevent overlapping runs
- cron job output is appended to `~/hexfall-cron.log`
- the VM clock is UTC, which is when games cut off and resolve at
- if the VM was down, the next hourly run backfills anything that was missed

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
- User profile endpoints (reading/updating user profiles)
- Backend Utilities
- Frontend Utilities

## One more thing? 

> Any additional comment you want to share with the course staff
