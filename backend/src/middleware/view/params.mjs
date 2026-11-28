// middleware functions for validating view endpoint inputs

import { param, query, validationResult } from 'express-validator';

// error handler for validators
function checkViewError(req, res, next) {
	const errors = validationResult(req);
	if (!errors.isEmpty()) return res.status(400).json('bad request');

	next();
}

// :userId must be uuid, to match db schema
export const validateUserId = [param('userId').isUUID(), checkViewError];

// page is optional; the endpoint falls back to the first page
export const validatePage = [query('page').optional().isInt({ min: 1 }).toInt(), checkViewError];
