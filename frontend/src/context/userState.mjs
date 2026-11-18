let currentUser = null;

export function getCurrentUser() {
	return currentUser;
}

export function setCurrentUser(username) {
	currentUser = username;
}
