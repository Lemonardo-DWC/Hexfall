# Hexfall

## Project Description

**Hexfall** is a daily game where the entire player population participate in the same game.
The game takes place on a hexagonal board with radius of 10 hexes. Each day, players are able
to submit/update their moves for the current day. Player moves consist of choosing a hex to
occupy and attack (attacking is optional). Additionally, each day, the game will have a special
modifier affecting how the final scores are resolved. Game submissions are frozen and aggregated
every midnight (UTC time).

```
Scoring System:

Occupying a hex:    + 1000 pts
Landing attacks:    + (players hit   / participating players) * 1000 pts
Receiving attacks:  - (hits received / participating players) * 1000 pts
*Pacifist bonus:    + 750 pts

* A player is considered a pacifist if they occupied a hex, but did not attack any hexes. The
  bonus is applied if they were hit by no more than 5% of the participating players

Modifiers (one per game, randomly assigned):

- Pacifist bonus is doubled
- Attackers hit by more than 30% of participants have a 1.5x multiplier for points deducted
  on attacks received.
- Attacks also affect adjacent hexes (attacks have a splash radius of 1 hex)
```

Players are able to view the results of past games, along with a summary of the moves of all
participants in the game, and the player's own performance. Each game's results open with an
animated replay of the board, revealing the occupied hexes, then the attacked hexes, then the
hexes that were both; it can be played again with a replay button. On the game board, hovering
over a hex enlarges it.

There is also a running leaderboard each week, which shows the standings of players who have
participated in at least one resolved game of that week. At the end of each week, the leaderboard
for that week is frozen and a new one will start the following day for the next week.

Users can create accounts by using either username+password, or Discord OAuth. They may also
bind their existing account to a Discord account, if they did not register with Discord OAuth.
Binding a Hexfall account to a Discord account allows users to use Discord OAuth for future
logins. Accounts that initially registered with Discord OAuth are unable to set a password
to log in with their username.

Each player has their own profile page where they can set their own profile images, status, and
an 'about me' section. Their profile page additionally includes account career stats like total
games played, attacks landed/received during their career, among other things. Players can export
their stats as a CSV file, or download them as a stat card image (PNG), which is rendered client-side.

Hexfall also has a Discord App that users can install to their Discord account/server. Three commands
are available to the user once the app is installed (`/leaderboard`, `/results`, `/stats`). These commands
allow the players to view the current leaderboard, results of the last resolved game, and their own
Hexfall account stats (or the stats of another Hexfall player). `/stats` can only be used on users
who registered using Discord OAuth, or has bound their Hexfall accounts to their Discord account.
These commands are 'slash commands' and can be invoked in servers where the Discord Bot/App for Discord
is installed. (There's an option to install for the user, but we weren't able to use it in channels where
the bot wasn't present) **Example usage:** `/results`, `/stats @wumpus`. (Wumpus is Discord's mascot)

Requests that can be abused are rate limited: login & registration endpoints are limited by IP addresses, move
submissions and profile/avatar updates are limited by user ids.

### Overall Project Structure:

```
Project Root
├── .dockerignore
├── .env ------------------------------- environment variables (not in repo, but present on VM)
├── .github
│   └── workflows
│       └── deploy.yml ----------------- ci
├── .gitignore
├── PROPOSAL.md ------------------------ original proposal (outdated; use this readme instead)
├── README.md -------------------------- this readme
├── SSH_KEYS
├── docker-compose.yml ----------------- docker compose
├── backend/...
├── frontend/...
└── internal
    ├── db ----------------------------- database scripts
    │   ├── 01_schema.sql
    │   ├── 02_views.sql
    │   ├── 03_seed_modifiers.sql
    │   ├── 04_connect_pg_simple.sql
    │   └── schema.md
    └── ops ---------------------------- server operations
        ├── crontab -------------------- cron schedule for the resolution job
        └── nginx-proxy.conf ----------- config for the nginx-proxy docker compose service (upload size limit)
```

### Frameworks and Libraries

Backend is built with Node.js, Express, PostgreSQL. Libraries used are:

- axios: network requests
- bcrypt: securely hashing, salting, and verifying credentials
- connect-pg-simple: storing session states in durable storage
- discord-interactions: to help with integrating discord APIs in the backend
- dotenv: to load environment variables
- express-rate-limit: rate limiting middleware
- express-session: session middleware
- express-validator: input processing (validating/sanitizing) middleware
- multer: handling uploads
- postgres: interacting with PostgreSQL database

Cryptographically secure nonces (for Discord OAuth `state`) are generated with Node's
built-in `node:crypto` module. Tests use Node's built-in `node:test` module.

Frontend is built with JS, React, Vite. Libraries used are:

- axios: network requests
- gsap: animations (game board hover, results replay)
- @gsap/react: useGSAP() hook for React, replacement for useEffect with added
               functionality of automatic cleanup
- react: components and hooks
- react-dom: for interacting with the DOM through react

The downloadable stat card is drawn with the browser's Canvas API.

Third-party API:

- Discord: OAuth2, Discord Bot/App interactions
           (slash commands to view certain statistics in Hexfall)

### Additional Details

A cron job runs a script (`backend/src/jobs/resolve.mjs`) every hour, resolving
games past their cutoff time, freezes final ranks for past weeks, and creates
upcoming games.

The script is safe to run any number of times; it skips finished work to avoid
double counting, and backfills when necessary.

Scoring is a function with no database access so it can be tested on mock data.
See `backend/src/game/scoring.test.mjs`

Uploads are limited to 5MB at every layer:

- Docker compose's nginx-proxy service
- Frontend's nginx
- Backend's avatar upload (multer)

## Deployment

The application is served over HTTPS, using acme-companion for automated certificate
management. The SSL certificates are signed by Lets Encrypt.

There are two nginx servers in front of the app. The `docker-compose.yml` nginx-proxy
service serves the app over HTTPS and forwards requests to the frontend's nginx.
The frontend's nginx routes requests to the backend if the path starts with `/api`,
otherwise the built React app is served directly by the frontend.

### CI

Github Actions are configured to run on two events: PRs, and pushes to `main`.

There are 2 jobs: `check` and `deploy`. `check` is ran on both events,
while `deploy` is only ran on pushes to `main`.

Check:

1. Checkout the current branch
2. Perform a syntax check on backend `.mjs` files
3. Install backend dependencies
4. Run backend tests
5. Builds the frontend after installing its dependencies
6. Uploads the frontend `dist/` directory as workflow artifact

Deploy:

1. Checkout the current branch
2. Downloads the frontend `dist/` workflow artifact
3. Preparing the Github Runner for SSH using the credential secrets in the project repo
4. Checks if the `.env` file is on the VM (`~/hexfall-env/.env`)
5. Copies the branch code and the `dist/` artifact to the VM (rsync)
6. Creates a symbolic link to the environment file `~/hexfall-env/.env`
   in the project root directory of the VM (`~/hexfall/`)
7. Restarts the containers on the VM after building fresh images of the
   new code to run the containers on

### Scheduled jobs (cron)

- on the hosting machine, cron runs an hourly resolution job (`internal/ops/crontab`), as a
  single-use container on the backend image (`docker compose run --rm`)
- `flock` is used to prevent overlapping runs
- cron job output is appended to `~/hexfall-cron.log`
- the host machine's clock is UTC; game cutoff and resolution times are based on this (UTC 00:00)
- if the host machine was down, the next hourly run backfills anything that was missed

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

# from backend/src (run the tests)
node --test
```
