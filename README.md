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

- `process.env.DEV_FRONTEND_DOMAIN`
- `process.env.DEV_BACKEND_DOMAIN`,
- `process.env.DEV_DISCORD_OAUTH_URL`

should be used appropriately in their respective contexts, and whereever `process.env.DOMAIN` is used,
should be left alone (currently only relevant for the discord redirect)

a github workflow will be setup to run on pushes to main, which will
deploy the application and will run a script to replace dev url paths with
the actual domain path

### Environment Variables

a local repository on the project VM has been set up: `~/hexfall-env/`

> [!important]
> do not add a remote to the repository

it contains a `README.md` on where to include it for each described situation,
and a `.env` file to copy to your local machine

### Backend

There is a `README.md` in `/backend/src/` describing the project structure of the backend

### Overall Project Structure

```
project root
├── backend
│   ├── Dockerfile
│   ├── .dockerignore
│   └── src
│       ├── app.mjs
│       ├── db
│       │   └── db.mjs
│       ├── .env
│       ├── middleware
│       │   └── auth
│       │       └── credentials.mjs
│       ├── package.json
│       ├── README.md
│       ├── routers
│       │   └── auth.mjs
│       └── util
│           ├── logger.mjs
│           └── sessions.mjs
├── frontend
│   ├── index.html
│   ├── nginx.conf
│   ├── package.json
│   ├── public
│   │   └── credits.html
│   ├── src
│   │   ├── hexmap.css
│   │   ├── hexmap.mjs
│   │   ├── leaderboard.css
│   │   ├── leaderboard.mjs
│   │   ├── main.mjs
│   │   ├── profile.css
│   │   ├── profile.mjs
│   │   └── style.css
│   └── vite.config.mjs
├── internal
│   └── db
│       ├── 01_schema.sql
│       ├── 02_views.sql
│       ├── 03_seed_modifiers.sql
│       └── schema.md
├── docker-compose.yml
├── .dockerignore
├── .env
├── .gitignore
├── PROPOSAL.md
├── README.md
└── SSH_KEYS
```

## Links

> Provide the link to your deployed application. Please make sure the link works.
- Deployed URL:

> Provide the link to your youtube video. Please make sure the link works.
- Video URL: 

## Project Description

> Provide a detailed description of your app

## Development

> Leaving deployment aside, explain how the app is built. Please describe the overall code design and be specific about the programming languages, framework, libraries and third-party api that you have used.

## Deployment

> Explain how you have deployed your application.


## Challenges

>What is the top 3 most challenging things that you have learned/developed for you app? Please restrict your answer to only three items. 

1.
2.
3.

## Contributions

> Describe the contribution of each team member to the project. Please provide the full name of each team member (but no student number).

## One more thing? 

> Any additional comment you want to share with the course staff
