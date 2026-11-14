# Hexfall — Database Schema (draft)

```mermaid
erDiagram
    USERS ||--o{ MOVES : submits
    GAMES ||--o{ MOVES : contains
    MODIFIERS ||--o{ GAMES : applies_to
    MOVES ||--o| DAILY_RESULTS : resolves_to
    USERS ||--o{ WEEKLY_RESULTS : earns

    USERS {
        uuid id PK
        citext username UK
        text password_hash "null for Discord-only accounts"
        text discord_id UK "nullable"
        text about_me
        text status
        text avatar_path
        text locale "en | fr"
        timestamptz created_at
        timestamptz updated_at
    }

    MODIFIERS {
        int id PK
        text key UK "eg. double_pacifist, splash_attack"
        jsonb params "eg. {multiplier: 2}"
    }

    GAMES {
        int id PK
        date game_date UK
        date week_start "Monday of this game's week"
        int modifier_id FK "nullable"
        game_status status "open | resolving | resolved"
        timestamptz cutoff_at
        timestamptz resolved_at
        int participant_count "set at resolution"
        jsonb replay "frozen snapshot for the animation"
        timestamptz discord_posted_at "record when bot auto posts result"
    }

    MOVES {
        int game_id PK, FK
        uuid user_id PK, FK
        smallint occupy_q "axial coords"
        smallint occupy_r
        smallint attack_q "null means pacifist"
        smallint attack_r
        timestamptz submitted_at
        timestamptz updated_at
    }

    DAILY_RESULTS {
        int game_id PK, FK
        uuid user_id PK, FK
        int players_hit "includes splash hits"
        int hits_received "includes splash hits"
        bool pacifist_bonus
        int attack_points
        int damage_points
        int bonus_points
        int total_points
        int daily_rank
    }

    WEEKLY_RESULTS {
        date week_start PK
        uuid user_id PK, FK
        int total_points
        int games_played
        int final_rank "null until the week ends"
    }
```

## Notes

- **One move per player per day**: resubmitting before cutoff is upsert
- **Shared hexes**: several players can occupy the same hex
- **Fixed board**: hexagonal board in axial coordinates `(q, r)`; radius is always the same for every game
- **Accounts**: at least one of `password_hash` / `discord_id` must be set
- **Resolution** write `DAILY_RESULTS`, upsert `WEEKLY_RESULTS`, set `GAMES.status = 'resolved'`
- **Weekly reset**: compute, set, and freeze `WEEKLY_RESULTS.final_rank` at end of week
- **Leaderboards** are computed by queries (maybe we can do some sort of caching for performance?)
- **Profile stats** (career attacks landed/received, top-N finishes, avg/best/worst weekly score) come from a queries over `DAILY_RESULTS` and `WEEKLY_RESULTS` (finished weeks only). Percentile is computed on read
- **Attacks landed** = number of players hit by a player's attack, including hits from splash attacks
