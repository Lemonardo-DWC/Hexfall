// middleware functions for validating game endpoint inputs

import { param, query, validationResult } from 'express-validator';

// error handler for validators
function checkGameError(req, res, next) {
	const errors = validationResult(req);
	if (!errors.isEmpty()) return res.status(400).json('bad request');

	next();
}

// :gameId must be a positive integer, to match the identity column on games
export const validateGameId = [param('gameId').isInt({ min: 1 }).toInt(), checkGameError];

// page is optional; the endpoint falls back to the first page
export const validatePage = [query('page').optional().isInt({ min: 1 }).toInt(), checkGameError];
