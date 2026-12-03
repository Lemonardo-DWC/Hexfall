// rate limiters for routes

import rateLimit from 'express-rate-limit';

// limiter factory
function limiter({ windowMs, limit, message, perUser = false }) {

	const options = {
		windowMs,
		limit,
		standardHeaders: 'draft-7',
		legacyHeaders: false,
		handler: (req, res) => res.status(429).json(message),
	};

	// per user limiter; otherwise defaults to ip
	if (perUser) {
		options.keyGenerator = (req) => `user:${req.session.userId}`;
	}

	return rateLimit(options);
}

// login, register
export const authLimiter = limiter({
	windowMs: 15 * 60 * 1000,
	limit: 20,
	message: 'too many attempts, try again in a few minutes',
	perUser: false,
});

// move submission
export const moveLimiter = limiter({
	windowMs: 60 * 1000,
	limit: 10,
	message: 'too many moves submitted, slow down',
	perUser: true,
});

// avatar and profile updates
export const uploadLimiter = limiter({
	windowMs: 10 * 60 * 1000,
	limit: 10,
	message: 'too many uploads, try again later',
	perUser: true,
});
