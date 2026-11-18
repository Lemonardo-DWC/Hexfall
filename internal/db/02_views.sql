-- Hexfall: derived views (leaderboard, profile stats)

-- AI-assisted

BEGIN;

-- Live weekly leaderboard with ties: same points = same rank.
-- Usage: SELECT * FROM weekly_leaderboard WHERE week_start = $1 ORDER BY rank LIMIT 50;
CREATE VIEW weekly_leaderboard AS
SELECT
  w.week_start,
  w.user_id,
  u.username,
  w.total_points,
  w.games_played,
  RANK() OVER (PARTITION BY w.week_start ORDER BY w.total_points DESC) AS rank,
  w.final_rank
FROM weekly_results w
JOIN users u ON u.id = w.user_id;

-- Profile stats. Top-N counts include the smaller tiers
-- (a 1st-place week also counts toward top 50).
-- Weekly averages and extremes only use finished weeks.
CREATE VIEW user_stats AS
SELECT
  u.id AS user_id,
  COALESCE(d.attacks_landed, 0)   AS career_attacks_landed,
  COALESCE(d.attacks_received, 0) AS career_attacks_received,
  COALESCE(d.games_played, 0)     AS career_games_played,
  COALESCE(w.top_1, 0)   AS top_1_finishes,
  COALESCE(w.top_50, 0)  AS top_50_finishes,
  COALESCE(w.top_150, 0) AS top_150_finishes,
  COALESCE(w.top_500, 0) AS top_500_finishes,
  w.avg_weekly   AS average_weekly_score,
  w.best_weekly  AS highest_weekly_score,
  w.worst_weekly AS lowest_weekly_score
FROM users u
LEFT JOIN (
  SELECT user_id,
         SUM(players_hit)   AS attacks_landed,
         SUM(hits_received) AS attacks_received,
         COUNT(*)           AS games_played
  FROM daily_results
  GROUP BY user_id
) d ON d.user_id = u.id
LEFT JOIN (
  SELECT user_id,
         COUNT(*) FILTER (WHERE final_rank = 1)    AS top_1,
         COUNT(*) FILTER (WHERE final_rank <= 50)  AS top_50,
         COUNT(*) FILTER (WHERE final_rank <= 150) AS top_150,
         COUNT(*) FILTER (WHERE final_rank <= 500) AS top_500,
         ROUND(AVG(total_points))::int AS avg_weekly,
         MAX(total_points)             AS best_weekly,
         MIN(total_points)             AS worst_weekly
  FROM weekly_results
  WHERE final_rank IS NOT NULL
  GROUP BY user_id
) w ON w.user_id = u.id;

-- Player percentile, based on average score over finished weeks.
-- 1.0 = best. Players with no finished weeks are left out.
CREATE VIEW user_percentile AS
SELECT
  user_id,
  PERCENT_RANK() OVER (ORDER BY average_weekly_score) AS percentile
FROM user_stats
WHERE average_weekly_score IS NOT NULL;

COMMIT;
