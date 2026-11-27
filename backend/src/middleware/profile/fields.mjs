// middleware functions for validating profile fields

import { body, param, validationResult } from 'express-validator';

// error handler for validators
function checkProfileError(req, res, next) {
	const errors = validationResult(req);
	if (!errors.isEmpty()) return res.status(400).json('bad request');

	next();
}

// :userId must be uuid
export const validateUserId = [param('userId').isUUID(), checkProfileError];

// status and about_me are both optional so a request can update either or both;
// length bound must match db constraints
export const validateProfileFields = [
	body('status').optional({ values: 'null' }).isString().trim().isLength({ max: 100 }),
	body('about_me').optional({ values: 'null' }).isString().trim().isLength({ max: 500 }),
	checkProfileError,
];
