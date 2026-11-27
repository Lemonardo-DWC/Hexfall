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
