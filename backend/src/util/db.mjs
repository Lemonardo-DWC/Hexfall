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
