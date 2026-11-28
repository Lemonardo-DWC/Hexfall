// session management

import 'dotenv/config';
import { logError } from '#root/util/logger.mjs';

// start session for user
export function startSession(req, res, user) {

	// regenerate session to prevent session fixation attack
	return new Promise((resolve, reject) => {
		req.session.regenerate((err) => {
			if (err) {
				// indicate couldnt start session for error handlers
				err.isSessionError = true;
				return reject(err);
			}

			req.session.username = user.username;
			req.session.userId   = user.id;

			setUsernameCookie(res, user.username);

			resolve();
		});
	});
}

// end current user session
export function endSession(req, res) {
	req.session.destroy(function (err) {
		if (err){
			logError('could not log out user', err);
			return res.status(500).json('could not log out user');
		}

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

