# Hexfall

> [!NOTE]
> This README should be used as reference for what the project consists of. `PROPOSAL.md` is outdated.
> See [changes from the proposal](#changes-from-the-proposal)
>
> credits can be found [here](https://cscc09f26-project-group-3.amazingcloud.space/credits.html).
> 
> Apparently Docker recently rebranded and also changed their website... so some of the
> references linking to Docker docs might be broken...

## Links

> Provide the link to your deployed application. Please make sure the link works.
- Deployed URL: [link](https://cscc09f26-project-group-3.amazingcloud.space)

> Provide the link to your youtube video. Please make sure the link works.
- Video URL: [link](https://youtu.be/5xOkF76kvAs)

## Project Description

> Provide a detailed description of your app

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

### Changes from the proposal

Dropped because of time constraints:

- live online user count and submitted-move counters
- localization (English and French) and local-time display of the daily cutoff
- shareable profile links with generated preview images

Changed:

- the Discord bot does not post daily results automatically; there wasn't a way for an installed
  app to select a channel to post in by itself, for the servers it's installed to. However, the
  functionality is still preserved with the `/results` slash command, which can be invoked by users.
- the stack does not have TypeScript, Tailwind CSS, WebSockets, GitHub Container Registry

## Development

> Leaving deployment aside, explain how the app is built. Please describe the overall code design and be specific about the programming languages, framework, libraries and third-party api that you have used.

### Overall Project Structure:

```
Project Root
├── .dockerignore
├── .env ------------------------------- environment files (not in repo, but present on VM)
├── .github
│   └── workflows
│       └── deploy.yml ----------------- ci
├── .gitignore
├── PROPOSAL.md ------------------------ original proposal (outdated; use this readme instead)
├── README.md -------------------------- this readme
├── SSH_KEYS
├── docker-compose.yml ----------------- docker compose
├── backend/...           (see 'backend/src/README.md')
├── frontend/...          (see 'frontend/README.md')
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

There are also separate README files in `backend/src` and `frontend` which
contain more information about the respective project structures of each of them.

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

> Explain how you have deployed your application.

The machine hosting the app is the course-provisioned VM.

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

- on the VM, cron runs an hourly resolution job (`internal/ops/crontab`), as a
  single-use container on the backend image (`docker compose run --rm`)
- `flock` is used to prevent overlapping runs
- cron job output is appended to `~/hexfall-cron.log`
- the VM clock is UTC; game cutoff and resolution times are based on this (UTC 00:00)
- if the VM was down, the next hourly run backfills anything that was missed

### Discord app

Some of the Discord setup are in the Discord Developer Portal:

- the app's 'Interactions Endpoint URL' points at
  `https://cscc09f26-project-group-3.amazingcloud.space/api/discord/interactions/`.
  Discord sends a signed `PING` request to this url when saving it, which the
  signature middleware answers on its own. Discord also does automated, routine checks
  against this endpoint for security, sometimes sending invalid signatures.
- the OAuth2 redirect urls for logging in and for account binding are registered on the
  portal, matching the `redirect_uri` values inside `DISCORD_OAUTH_URL` and `DISCORD_BIND_URL`

Slash commands are registered by hand, as a single-use container on the VM:

```bash
docker compose run --rm -T backend npm run register-commands
```

> [!NOTE]
> The slash commands registration script technically can be used on a local dev machine,
> since it just needs to send an authenticated request to Discord's API. The backend
> README talks about this

The app's command set matches `backend/src/discord/commands.mjs` exactly, so
deleting a command there removes it from Discord on the next run, and any new/modified
commands are upserted.

### Backend logs

The backend app has a logging middleware, and error logging functions for tracking
app activity and auditing user actions. Check the log by running the following
command in the project root on the VM (`~/hexfall/`):

```bash
docker compose logs -f backend
```

## Challenges

> What is the top 3 most challenging things that you have learned/developed for you app? Please restrict your answer to only three items. 

1. Implementing communications with Discord APIs for OAuth and user interactions. It took a lot of
   time and effort to go through the documentation to extract what was needed for Hexfall, and
   required frequent backs and forths between code and docs during implementation. In addition to
   matching responses to Discord's interactions data structures, there were other non-functional
   things that needed attention, such as security via the `state` parameter during OAuth, and validating
   request headers and signatures (though Discord provided the middleware implementation for validating
   request headers and signatures, so we only needed to use it as told).
2. Using React components to develop the frontend, we weren't very familiar with this framework. So we had
   to learn and implement things as we developed. To name a few: components, hooks (useState, useEffect, useContext),
   'createPortal' API from 'react-dom', rendering behaviour/order (triggering renders on updating state, rendering
   components, committing changes; effects run after commits). Implementing the game board was a bit challenging,
   since we had to learn how to use the `polygon` element to generate the board, and then managing states to record
   user actions.
3. Working with graphics rendering in Javascript using HTML elements was new, and going through the documentation
   took some time. Also, animations with GSAP were tricky, as we needed to learn a few concepts presented in this
   library (such as timelines and tweens); it took some time to get familiar. Additionally, we also needed to figure
   out how to composing everything with `useGSAP()`, which is GSAP's useEffect in React, but it also handles animation
   cleanup. When implementing the animations, we needed tools from all three of JavaScript built-ins, React, and GSAP.

## Contributions

> Describe the contribution of each team member to the project. Please provide the full name of each team member (but no student number).

Le Xu:

- Docker setup (docker-compose.yml, Dockerfile)
- CI/CD and automation setup
	* Github Actions
	* Nginx
	* cron
- Initial DB setup
	* sql scripts
	* credentials and networking
- Discord OAuth and Bot/App integration
	* users can use Discord for OAuth login/registration
	* users can install the Hexfall app to their Discord account or server and use slash commands
	* Discord command registration script
- Backend work
	* Routers for auth, game, profile, views, and Discord
	* Middlewares used for endpoints in each router
	* Rate limiting on non-Discord endpoints
	* Utility files to help with implementation of all/most backend functions
	* Game resolution script
	* Test for game scoring function
- Frontend work
	* API request wrapper for axios
	* Auth API requests and UI Components
	* User and Notifier context providers
	* Overlay helper component
	* Game board and replay animations

Xiaoran Zhang:

- Frontend development
    * Initial frontend implementation using HTML, CSS, and JavaScript
    * Migration of frontend pages to React
    * Page navigation and React state management
    * Game, Leaderboard, Profile, and Result History pages
- Game board and visualization
    * Hexagonal coordinate system and dynamic SVG rendering
    * Interactive occupation and attack selection
    * Game countdown timer
    * Historical game results and interactive replay
- Frontend-backend integration
    * API requests for game, leaderboard, profile, and game results
    * Move submission, updates, and state restoration
    * Leaderboard and game history pagination
    * Profile editing and avatar uploads
    * Career statistics display and CSV export
- UI/UX design
    * Overall frontend redesign and CSS styling
    * Welcome page and navigation menu
    * Leaderboard, profile, and game results interfaces
    * Frontend code cleanup

## One more thing? 

> Any additional comment you want to share with the course staff

## Leftover Dev Reference Stuff (For Interested Readers)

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
