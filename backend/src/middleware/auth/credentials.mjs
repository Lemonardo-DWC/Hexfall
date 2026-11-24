// middleware functions for validating user credentials for auth contexts

import { body, validationResult } from 'express-validator';

// helper to return appropriate middleware functions in an array
function validateCredentials(opt) {

	// oauth middleware
	if (opt.isOauth) {
		return [validateUsername(), checkCredentialsError];
	}

	// username + password middleware
	return [validateUsername(), validatePassword(), checkCredentialsError];
}

// check for username: string, alphanumeric, length in [3, 32], whitespace trimmed
function validateUsername() {
	return body('username').isString().trim().isLength({ min: 3, max: 32 }).isAlphanumeric();
}

// check for password: length >= 8
function validatePassword() {
	return body('password').isString().isLength({ min: 8 });
}

// error handler for validators
function checkCredentialsError(req, res, next) {
	const errors = validationResult(req);
	if (!errors.isEmpty()) return res.status(400).json('bad request');
	
	next()
}

export default validateCredentials;
