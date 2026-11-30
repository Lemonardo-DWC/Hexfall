// utilities for transforming database rows into objects for clients to use

// extracts user data into object for client to use; avatar filename stays internal
export function toUserProfile(user) {
	return {
		id:         user.id,
		username:   user.username,
		status:     user.status,
		about_me:   user.about_me,
		avatar_url: user.avatar_path ? `/api/profile/${user.id}/avatar/` : null,
		created_at: user.created_at,
	};
}

// extracts the session user's own profile into object for client to use
//
// IMPORTANT: adds fields only the owner is allowed to see; user only for
//            '/me/' routes
export function toMyProfile(user) {
	return {
		...toUserProfile(user),
		discord_linked: Boolean(user.discord_id),
	};
}

// extracts move data into object for client to use
export function toMove(move) {
	return {
		occupy_q:     move.occupy_q,
		occupy_r:     move.occupy_r,
		attack_q:     move.attack_q,
		attack_r:     move.attack_r,
		submitted_at: move.submitted_at,
		updated_at:   move.updated_at,
	};
}

// extracts the current game's data into object for client to use
//
// IMPORTANT: move is the requesting user's own submission only;
//            moves by other players are hidden until game resolves
export function toCurrentGame(game, move) {
	return {
		game_date: game.game_date,
		status:    game.status,
		cutoff_at: game.cutoff_at,
		modifier:  game.modifier_key ? { key: game.modifier_key, params: game.modifier_params } : null,
		submitted: Boolean(move),
		move:      move ? toMove(move) : null,
	};
}

// extracts career stats of a player into object for client to use
//
// IMPORTANT: the weekly scores and the percentile are null until the player has
//            finished at least one week; user_percentile is based on players who
//            have finished at least one week
export function toUserStats(stats) {
	return {
		user_id:                 stats.user_id,
		career_attacks_landed:   stats.career_attacks_landed,
		career_attacks_received: stats.career_attacks_received,
		career_games_played:     stats.career_games_played,
		top_1_finishes:          stats.top_1_finishes,
		top_50_finishes:         stats.top_50_finishes,
		top_150_finishes:        stats.top_150_finishes,
		top_500_finishes:        stats.top_500_finishes,
		average_weekly_score:    stats.average_weekly_score,
		highest_weekly_score:    stats.highest_weekly_score,
		lowest_weekly_score:     stats.lowest_weekly_score,
		percentile:              stats.percentile,
	};
}

// extracts a leaderboard standing into object for client to use
//
// IMPORTANT: final_rank is null until weekly resolution; rank is the
//            live standing (ties share the same rank; no tiebreaker system)
export function toLeaderboardEntry(entry) {
	return {
		user_id:      entry.user_id,
		username:     entry.username,
		total_points: entry.total_points,
		games_played: entry.games_played,
		rank:         entry.rank,
		final_rank:   entry.final_rank,
	};
}
