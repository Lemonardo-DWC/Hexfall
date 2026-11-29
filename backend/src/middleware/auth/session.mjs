// middleware functions for checking existence of a user session

export function requireSession(req, res, next) {

	if (!req.session?.userId) return res.status(401).json('access denied');

	next();
}

// middleware factory:
// same check as requireSession, but redirects instead of responding with json.
// used for endpoints a browser lands on directly (like the discord callbacks)
export function requireSessionRedirect(redirectUrl) {

	return function (req, res, next) {

		if (!req.session?.userId) return res.redirect(redirectUrl);

		next();
	};
}
