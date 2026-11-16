// auth endpoints
//
// IMPORTANT: endpoints assume user inputs have already been
//            processed and are safe to use directly

import express from 'express';
import session from 'express-session';
import { compare, hash } from 'bcrypt';
import { HexfallDb, PG_UNIQUE_VIOLATION } from '#root/db/db.mjs';
import { logError } from '#root/util/logger.mjs';
import { startSession, endSession } from '#root/util/sessions.mjs';
import validateCredentials from '#root/middleware/auth/credentials.mjs';

const AuthRouter = express.Router();

const SALT_ROUNDS = 10;

// user inputs: username, password
AuthRouter.post('/register', validateCredentials(), async (req, res) => {

		const username = String(req.body.username);
		const password = String(req.body.password);

		try {
			// hash password
			const pwHash = await hash(password, SALT_ROUNDS);

			// insert user
			const [user] = await HexfallDb`
				insert into users (username, password_hash)
				values (${username}, ${pwHash})
				returning id, username
			`;

			// start session
			startSession(req, res, user);

			return res.status(201).json(`account created for ${username}, you have been automatically logged in`);

		} catch (err) {
			if (err.code == PG_UNIQUE_VIOLATION) {
				return res.status(409).json(`user already exists`);
			}

			logError('failed to create user account', err);
			return res.status(500).json('failed to create user account');
		}
});

// user inputs: username, password
AuthRouter.post('/login', validateCredentials(), async (req, res) => {

	const username = String(req.body.username);
	const password = String(req.body.password);

	try {
		// find user
		const [user] = await HexfallDb`
			select username, password_hash
			from users
			where username = ${username}
		`;

		if (!user || !user.password_hash)
			return res.status(401).json('access denied');

		// validate pw
		const valid = await compare(password, user.password_hash);

		if (!valid)
			return res.status(401).json('access denied');

		// start session
		startSession(req, res, user);

		return res.json(`logged in as user: ${username}`);

	} catch (err) {
		logError('failed to log user in', err);
		return res.status(500).json('failed to log user in');
	}
});

// user inputs: NONE
AuthRouter.delete('/logout/', async (req, res) => {

	endSession(req, res);
});

export default AuthRouter;
