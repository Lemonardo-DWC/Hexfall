// session management

import 'dotenv/config';

// start session for user
export function startSession(req, res, user) {
	req.session.username = user.username;
	req.session.userId   = user.id;

	// remove discordUser from session memory
	delete req.session.discordUser;

	setUsernameCookie(res, user.username);
}

// end current user session
export function endSession(req, res) {
	req.session.destroy(function (err) {
		if (err) return res.status(500).json('could not log out user');

		// clear cookies
		res.clearCookie('connect.sid');
		clearUsernameCookie(res);

		return res.json('user has been logged out');
	});
}

export function setUsernameCookie(res, username) {
	res.cookie('username', username, {
		maxAge: 1000 * 60 * 60 * 24 * 7, // one week in milliseconds
		secure: process.env.NODE_ENV == 'production', // sets the secure flag only with HTTPS in production 
		sameSite: true
	})
}

export function clearUsernameCookie(res) {
	res.clearCookie('username', {
		maxAge: 1000 * 60 * 60 * 24 * 7, // one week in milliseconds
		secure: process.env.NODE_ENV == 'production', // sets the secure flag only with HTTPS in production 
		sameSite: true
	});
}

