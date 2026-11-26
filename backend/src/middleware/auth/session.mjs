// middleware function for checking existence of a user session

function requireSession(req, res, next) {

	if (!req.session?.userId) return res.status(401).json('access denied');

	next();
}

export default requireSession;
