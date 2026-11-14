-- Hexfall: tables, types, constraints, indexes
-- Requires PostgreSQL 13+ (gen_random_uuid() is built in).

-- AI-assisted

BEGIN;

CREATE EXTENSION IF NOT EXISTS citext;

-- ---------------------------------------------------------------------------
-- Board size
-- Axial coordinates (q, r) on a hexagonal board of radius 10.
-- To change the radius, edit hex_on_board() below and the matching app constant.
-- ---------------------------------------------------------------------------
CREATE FUNCTION hex_on_board(q smallint, r smallint) RETURNS boolean
LANGUAGE sql IMMUTABLE AS $$
  SELECT abs(q) <= 10 AND abs(r) <= 10 AND abs(q + r) <= 10
$$;

-- Keeps updated_at current on UPDATE.
CREATE FUNCTION set_updated_at() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END
$$;

-- ---------------------------------------------------------------------------
-- USERS
-- ---------------------------------------------------------------------------
CREATE TABLE users (
  id            uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  username      citext      NOT NULL UNIQUE
                            CHECK (char_length(username) BETWEEN 3 AND 32),
  password_hash text,                         -- null for Discord-only accounts
  discord_id    text        UNIQUE,           -- Discord snowflake, kept as a string
  about_me      text        CHECK (char_length(about_me) <= 500),
  status        text        CHECK (char_length(status) <= 100),
  avatar_path   text,
  locale        text        NOT NULL DEFAULT 'en' CHECK (locale IN ('en', 'fr')),
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT users_has_login CHECK (password_hash IS NOT NULL OR discord_id IS NOT NULL),
  CONSTRAINT users_discord_id_format CHECK (discord_id ~ '^[0-9]{1,20}$')
);

CREATE TRIGGER users_updated_at BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ---------------------------------------------------------------------------
-- MODIFIERS
-- Behaviour lives in code; the resolver switches on `key`.
-- The frontend uses `key` to look up translated names/descriptions.
-- ---------------------------------------------------------------------------
CREATE TABLE modifiers (
  id     int   GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  key    text  NOT NULL UNIQUE CHECK (key ~ '^[a-z][a-z0-9_]*$'),
  params jsonb NOT NULL DEFAULT '{}'::jsonb
);

-- ---------------------------------------------------------------------------
-- GAMES (one per day)
-- ---------------------------------------------------------------------------
CREATE TYPE game_status AS ENUM ('open', 'resolving', 'resolved');

CREATE TABLE games (
  id                int         GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  game_date         date        NOT NULL UNIQUE,   -- in the canonical game timezone
  week_start        date        NOT NULL           -- Monday of game_date's week
                    GENERATED ALWAYS AS (date_trunc('week', game_date::timestamp)::date) STORED,
  modifier_id       int         REFERENCES modifiers (id),
  status            game_status NOT NULL DEFAULT 'open',
  cutoff_at         timestamptz NOT NULL,
  resolved_at       timestamptz,
  participant_count int         CHECK (participant_count >= 0),
  replay            jsonb,                          -- frozen snapshot for the animation
  discord_posted_at timestamptz,                    -- set once the bot has posted results

  CONSTRAINT games_resolved_fields CHECK (
    status <> 'resolved'
    OR (resolved_at IS NOT NULL AND participant_count IS NOT NULL)
  )
);

CREATE INDEX games_week_start_idx ON games (week_start);

-- ---------------------------------------------------------------------------
-- MOVES (one per player per game; resubmit with INSERT ... ON CONFLICT DO UPDATE)
-- Several players may occupy the same hex.
-- attack_q/attack_r both null = pacifist.
-- ---------------------------------------------------------------------------
CREATE TABLE moves (
  game_id      int         NOT NULL REFERENCES games (id) ON DELETE CASCADE,
  user_id      uuid        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  occupy_q     smallint    NOT NULL,
  occupy_r     smallint    NOT NULL,
  attack_q     smallint,
  attack_r     smallint,
  submitted_at timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now(),

  PRIMARY KEY (game_id, user_id),
  CONSTRAINT moves_occupy_on_board CHECK (hex_on_board(occupy_q, occupy_r)),
  CONSTRAINT moves_attack_both_or_neither CHECK ((attack_q IS NULL) = (attack_r IS NULL)),
  CONSTRAINT moves_attack_on_board CHECK (attack_q IS NULL OR hex_on_board(attack_q, attack_r))
);

-- "Who is on this hex?" during resolution and replay.
CREATE INDEX moves_occupy_idx ON moves (game_id, occupy_q, occupy_r);

CREATE TRIGGER moves_updated_at BEFORE UPDATE ON moves
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Reject moves once a game is past its cutoff or no longer open.
CREATE FUNCTION moves_require_open_game() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  g games%ROWTYPE;
BEGIN
  SELECT * INTO g FROM games WHERE id = NEW.game_id;
  IF g.status <> 'open' OR now() >= g.cutoff_at THEN
    RAISE EXCEPTION 'game % is closed for moves', NEW.game_id
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END
$$;

CREATE TRIGGER moves_open_game BEFORE INSERT OR UPDATE ON moves
  FOR EACH ROW EXECUTE FUNCTION moves_require_open_game();

-- ---------------------------------------------------------------------------
-- DAILY_RESULTS (written by the resolution job; one per move)
-- players_hit / hits_received include splash hits.
-- ---------------------------------------------------------------------------
CREATE TABLE daily_results (
  game_id        int     NOT NULL,
  user_id        uuid    NOT NULL,
  players_hit    int     NOT NULL DEFAULT 0 CHECK (players_hit >= 0),
  hits_received  int     NOT NULL DEFAULT 0 CHECK (hits_received >= 0),
  pacifist_bonus boolean NOT NULL DEFAULT false,
  attack_points  int     NOT NULL DEFAULT 0 CHECK (attack_points >= 0),
  damage_points  int     NOT NULL DEFAULT 0 CHECK (damage_points >= 0),
  bonus_points   int     NOT NULL DEFAULT 0 CHECK (bonus_points >= 0),
  total_points   int     NOT NULL,
  daily_rank     int     NOT NULL CHECK (daily_rank >= 1),

  PRIMARY KEY (game_id, user_id),
  FOREIGN KEY (game_id, user_id) REFERENCES moves (game_id, user_id) ON DELETE CASCADE
);

CREATE INDEX daily_results_user_idx ON daily_results (user_id);
CREATE INDEX daily_results_rank_idx ON daily_results (game_id, daily_rank);

-- ---------------------------------------------------------------------------
-- WEEKLY_RESULTS (upserted on each daily resolution; final_rank frozen at week close)
-- ---------------------------------------------------------------------------
CREATE TABLE weekly_results (
  week_start   date NOT NULL CHECK (extract(isodow FROM week_start) = 1),
  user_id      uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  total_points int  NOT NULL DEFAULT 0,
  games_played int  NOT NULL DEFAULT 0 CHECK (games_played BETWEEN 0 AND 7),
  final_rank   int  CHECK (final_rank >= 1),   -- null until the week closes

  PRIMARY KEY (week_start, user_id)
);

CREATE INDEX weekly_results_user_idx ON weekly_results (user_id);
CREATE INDEX weekly_results_board_idx ON weekly_results (week_start, total_points DESC);

COMMIT;
