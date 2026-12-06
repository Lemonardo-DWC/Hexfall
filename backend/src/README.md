# Backend Structure

## Local Dev

From backend root directory:

```bash
npm run dev
```

backend app is served on `localhost:3000`

the scheduled resolution job is ran separately, and is safe to run any number of times:

```bash
npm run resolve
```

in production, cron runs the same job every hour; see `internal/ops/crontab`

registering the discord slash commands; the app's commands end up matching
`discord/commands.mjs` exactly, so unlisted commands are removed:

```bash
npm run register-commands
```

running the tests

```bash
node --test
```

## Current Structure

```
backend/
├── Dockerfile
├── .dockerignore
└── src
    ├── app.mjs --------------------- backend app entry point
    ├── db      --------------------- database stuff for backend only; the 'internal' directory at project root holds the query scripts
    │   └── db.mjs
    ├── .env ------------------------ environment variables (needed for local dev only; root directory has a .env from which docker compose pulls environment variables from)
    ├── discord --------------------- discord bot; slash commands and command registration
    │   ├── commandDispatcher.mjs --- routes an interaction to its command handler
    │   ├── commandHelper.mjs ------- queues commands and registers them with discord
    │   ├── commands ---------------- one file per slash command
    │   │   ├── leaderboardCommand.mjs
    │   │   ├── resultsCommand.mjs
    │   │   └── statCommand.mjs
    │   └── commands.mjs ------------ command definitions; register by running 'npm run register-commands'
    ├── game ------------------------ game rules; pure functions, no database access
    │   ├── board.mjs --------------- board radius and bounds check
    │   ├── scoring.mjs ------------- scores one game's moves into per-player results
    │   └── scoring.test.mjs -------- unit tests for scoring
    ├── jobs ------------------------ scripts to run on a schedule outside of the app
    │   └── resolve.mjs ------------- resolves overdue games, freezes finished weeks, creates upcoming games
    ├── middleware ------------------ middleware for validation, sanitization, etc. (kinda like ETL for request contents)
    │   ├── auth -------------------- authentication/authorization middleware
    │   │   ├── credentials.mjs
    │   │   ├── discord.mjs
    │   │   ├── session.mjs
    │   │   └── state.mjs
    │   ├── game -------------------- game actions middleware
    │   │   ├── move.mjs
    │   │   └── params.mjs
    │   ├── profile ----------------- profile actions middleware
    │   │   ├── avatar.mjs
    │   │   └── fields.mjs
    │   ├── rateLimit.mjs ----------- rate limiters for auth, move submission and profile updates
    │   └── view -------------------- view input middleware
    │       └── params.mjs
    ├── package.json ---------------- package.json
    ├── pnpm-lock.yaml
    ├── pnpm-workspace.yaml
    ├── README.md ------------------- this readme
    ├── routers --------------------- routers for endpoints, to avoid cluttering app.mjs
    │   ├── auth.mjs
    │   ├── discord.mjs
    │   ├── game.mjs
    │   ├── profile.mjs
    │   └── views.mjs
    └── util ------------------------ utility files
        ├── db.mjs ------------------ contains objects to extract database rows into, for client use
        ├── discord.mjs ------------- discord id lookup and interaction text formatting
        ├── files.mjs --------------- file operation wrappers
        ├── logger.mjs -------------- logging utilities (server-side diagnostics)
        ├── paths.mjs --------------- constants for directories, paths
        ├── sessions.mjs ------------ session management utilities (for auth)
        ├── timeFormatter.mjs ------- time formatting helpers
        └── url.mjs ----------------- url operation helpers
```

## Endpoints (INTENDED FOR DEVELOPMENT REFERENCE ONLY)

> [!NOTE]
> This section was written with the help of AI, check the code
> if any unexpected behaviour comes up

Endpoint inputs and outputs are json. Errors are a json string.

Session endpoints respond with `401 "access denied"` if there is no
logged in session.

`500` responses are possible on any endpoint that has function
calls that may fail, and are logged server-side.

Some endpoints are rate limited (`middleware/rateLimit.mjs`), and respond with a `429` json
string once the limit is hit; counts are kept in memory, so they reset when the backend restarts.
Responses include the standard `RateLimit` and `RateLimit-Policy` headers.

| limiter | endpoints | counted per | limit |
| --- | --- | --- | --- |
| auth | `POST /api/auth/register/`, `/login/`, `/register/discord/oauth/` | IP address | 20 per 15 minutes |
| move | `PUT /api/game/today/move/` | user | 10 per minute |
| upload | `PATCH /api/profile/me/`, `PUT /api/profile/me/avatar/` | user | 10 per 10 minutes |

The client IP comes from `X-Forwarded-For`, which is trusted for the two proxies in front of the
backend (`trust proxy` is `2` in `app.mjs`).

### Auth (`/api/auth/`)

| method | path | input | success | errors |
| --- | --- | --- | --- | --- |
| POST | `/register/` | `{ username, password }` | `201` message, logged in | `400`, `409`, `429` |
| POST | `/login/` | `{ username, password }` | `200` message | `400`, `401`, `429` |
| DELETE | `/logout/` | none | `200` message | |
| GET | `/session/` | none | `200 { userId, username, discord_linked }` | `401` |
| GET | `/init_oauth/discord/:action/` | `:action` `oauth` or `bind_account` | `302` to discord | `400` |
| GET | `/redirect/discord/oauth/` | `?code`, `?state` | `302` to frontend | |
| GET | `/redirect/discord/bind_account/` | `?code`, `?state` | `302` to frontend | |
| POST | `/register/discord/oauth/` | `{ username }` | `201` message, logged in | `400`, `409`, `429` |

`username` is trimmed alphanumeric string, 3 to 32 characters; `password` is 8 or more characters.

Logging in sets an httpOnly session cookie in addition to a readable `username` cookie for the
frontend. Discord redirects users to `/redirect/discord/oauth/`, clients dont access this
endpoint directly; if the discord account has no user yet, the redirect right after contains
the query string `?discord_register=1`, which the frontend finishes through `/register/discord/oauth/`.

`:action` indicates which flow to start: `oauth` to log in or register with discord,
`bind_account` to attach a discord account to the logged in user. Both end on their own
redirect endpoint above. Binding reports its outcome back to the frontend as
`?discord_bind=`, which is one of `success`, `already_bound`, `taken`, or `not_logged_in`.

### Profile (`/api/profile/`)

| method | path | access | input | errors |
| --- | --- | --- | --- | --- |
| GET | `/me/` | session | none | `401`, `404` |
| PATCH | `/me/` | session | `{ status?, about_me? }` | `400`, `401`, `404`, `429` |
| PUT | `/me/avatar/` | session | multipart, field `avatar` | `400`, `401`, `404`, `413`, `429` |
| DELETE | `/me/avatar/` | session | none | `401`, `404` |
| GET | `/:userId/` | public | `:userId` uuid | `400`, `404` |
| GET | `/:userId/avatar/` | public | `:userId` uuid | `400`, `404` |

Every route except the avatar file responds with the same object, where `status`,
`about_me` and `avatar_url` are null when unset:

```
{ id, username, status, about_me, avatar_url, created_at }
```

The `/me/` routes add one field only the owner is allowed to see; the discord id
itself is never sent:

```
{ ..., discord_linked }
```

- writes always target the session user, none of them take a user id
- `status` is at most 100 characters and `about_me` at most 500; an omitted field keeps
  the current value, `""` clears it, and `400` when both are missing
- avatar is one png, jpeg or webp up to 5MB, replacing and deleting the previous file
- `GET /:userId/avatar/` serves the image itself with `Cache-Control: no-cache`

### Game (`/api/game/`)

| method | path | access | input | success | errors |
| --- | --- | --- | --- | --- | --- |
| GET | `/today/` | public | none | `200` game | `404` |
| PUT | `/today/move/` | session | `{ occupy_q, occupy_r, attack_q?, attack_r? }` | `201` first submit, `200` edit | `400`, `401`, `404`, `409`, `429` |
| GET | `/archive/` | public | `?page` int >= 1, default 1 | `200` page | `400` |
| GET | `/:gameId/` | public | `:gameId` int >= 1 | `200` game details | `400`, `404` |
| GET | `/:gameId/myresult/` | session | `:gameId` int >= 1 | `200` result | `400`, `401`, `404` |

```
{ game_date, status, cutoff_at, modifier: { key, params }, submitted,
  move: { occupy_q, occupy_r, attack_q, attack_r, submitted_at, updated_at } }
```

- `move` is the caller's own submission only, null without a session or before
  submitting; users are unable to see moves of other players until a game is resolved
- coordinates are integers on a radius 10 board (`game/board.mjs`): `|q|`, `|r|` and
  `|q + r|` all `<= 10`
- both occupy coordinates are required
- attack coordinates are optional, but both are required when attacking (cant only
  specify one attack coordinate)
    * if the attack coordinates are left out, the previously submitted attack is cleared
- `409` once the game is past its cutoff or no longer open

The game archive lists resolved games only, newest first, 20 per page:

```
{ page, page_size, has_next,
  entries: [ { game_id, game_date, modifier, participant_count, resolved_at,
               winner: { user_id, username, total_points }, my_total_points } ] }
```

- `my_total_points` is the caller's score for that game; null when they did not play
  it, or when they aren't logged in
- `winner` is a player who finished at `daily_rank` 1, null for a game nobody played;
  ties share the rank, only one of them is shown

Details of one game, includes replay summary and the top 50 standings:

```
{ game_id, game_date, status, modifier, participant_count, resolved_at,
  hexes: [ { q, r, occupants, attacks } ],
  standings: [ { user_id, username, total_points, daily_rank } ] }
```

- `hexes` is the per-hex replay summary, `attacks` counts splash hits,
  and it is empty for a game that has not resolved
- `standings` is empty until the game resolves

`/:gameId/myresult/` is the user's own scoring breakdown for a game, `404` when they
did not play it or it has not resolved:

```
{ players_hit, hits_received, pacifist_bonus,
  attack_points, damage_points, bonus_points, total_points, daily_rank }
```

### Views (`/api/views/`)

Endpoints over the derived views in `internal/db/02_views.sql`.

| method | path | access | input | success | errors |
| --- | --- | --- | --- | --- | --- |
| GET | `/stats/:userId/` | public | `:userId` uuid | `200` stats | `400`, `404` |
| GET | `/leaderboard/` | public | `?page` int >= 1, default 1 | `200` page | `400` |

```
{ user_id, career_attacks_landed, career_attacks_received, career_games_played,
  top_1_finishes, top_50_finishes, top_150_finishes, top_500_finishes,
  average_weekly_score, highest_weekly_score, lowest_weekly_score, percentile }

{ week_start, page, page_size, has_next,
  entries: [{ user_id, username, total_points, games_played, rank, final_rank }] }
```

- career stats start at 0; the weekly scores and `percentile` are null until the
  player has a week which the resolution job has finalized
- `rank` is the standing of the current week and is shared on ties; `final_rank`
  is null until the week is resolved
- 50 standings per page; `week_start` is null before the week has results, or when
  paged past the end

### Discord (`/api/discord/`)

Called by discord, not by clients.

| method | path | access | input | success | errors |
| --- | --- | --- | --- | --- | --- |
| POST | `/interactions/` | signature | an interaction object | `200` interaction response | `400`, `401` |

- requests are verified against `DISCORD_PUBLIC_KEY` by `verifyKeyMiddleware` from
  `discord-interactions`, which rejects a bad or missing signature with `401` and
  answers discord's `PING` checks on its own
- **this router is mounted before `express.json()` in `app.mjs`**, because signature
  verification needs the raw request body; everything after it is parsed as usual
- an application command is handed to `discord/commandDispatcher.mjs`, which routes on
  the command name and answers an unknown name, or a handler that threw, with an
  ephemeral message. Any other interaction type is `400`
- the commands are `/leaderboard` (this week's top 50, plus the caller's standing),
  `/stats` (a player's profile and career stats, the caller's if no user is given), and
  `/results` (the latest resolved game, plus the caller's result)
- commands read the database directly rather than calling the rest api, and find the
  caller by matching `users.discord_id` against the discord user id, so an unbound
  discord account gets told to bind first
