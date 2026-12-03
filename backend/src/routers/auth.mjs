// auth endpoints
//
// IMPORTANT: endpoints assume user inputs have already been
//            processed by middleware and are safe to use directly

import 'dotenv/config';
import express from 'express';
import { compare, hash } from 'bcrypt';
import { randomBytes } from 'node:crypto';

import HexfallDb, { PG_UNIQUE_VIOLATION } from '#root/db/db.mjs';
import { logError } from '#root/util/logger.mjs';
import { addQueryParam } from '#root/util/url.mjs';
import { authLimiter } from '#root/middleware/rateLimit.mjs';

import {
	startSession,
	endSession,
	setUsernameCookie,
	clearUsernameCookie,
} from '#root/util/sessions.mjs';

import validateCredentials from '#root/middleware/auth/credentials.mjs';
import checkState from '#root/middleware/auth/state.mjs';
import { requireSessionRedirect } from '#root/middleware/auth/session.mjs';
import { loadDiscordUser, processAction} from '#root/middleware/auth/discord.mjs';

const AuthRouter = express.Router();

const SALT_ROUNDS = 10;

// IMPORTANT: these constants must be identical to DISCORD_OAUTH_URL
//            and DISCORD_BIND_URL, respectively
const DISCORD_OAUTH_REDIRECT = `${process.env.BACKEND_URL}/api/auth/redirect/discord/oauth`;
const DISCORD_BIND_REDIRECT  = `${process.env.BACKEND_URL}/api/auth/redirect/discord/bind_account`;

// user inputs: username, password
AuthRouter.post('/register/', authLimiter, validateCredentials({ isOauth: false }), async (req, res) => {

	const { username, password } = req.body;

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
		await startSession(req, res, user);

		return res.status(201).json(`account created for ${username}, you have been automatically logged in`);

	} catch (err) {
		if (err.code == PG_UNIQUE_VIOLATION) {
			return res.status(409).json(`user already exists`);
		}

		if (err.isSessionError) {
			logError('account created but failed to start user session', err);
			return res.status(500).json('account created but failed to start user session');
		}

		logError('failed to create user account', err);
		return res.status(500).json('failed to create user account');
	}
});

// user inputs: username, password
AuthRouter.post('/login/', authLimiter, validateCredentials({ isOauth: false }), async (req, res) => {

	const { username, password } = req.body;

	try {
		// find user
		const [user] = await HexfallDb`
			select id, username, password_hash
			from users
			where username = ${username}
		`;

		if (!user || !user.password_hash)
			return res.status(401).json('access denied');

		// validate password
		const valid = await compare(password, user.password_hash);

		if (!valid)
			return res.status(401).json('access denied');

		// start session
		await startSession(req, res, user);

		return res.json(`logged in as user: ${username}`);

	} catch (err) {
		logError('failed to log user in', err);
		return res.status(500).json('failed to log user in');
	}
});

// user inputs: NONE
AuthRouter.delete('/logout/', (req, res) => {

	endSession(req, res);
});

// user inputs: action
AuthRouter.get('/init_oauth/discord/:action/', processAction, (req, res) => {

	// see this link for detailed explaination regarding 'state':
	// https://docs.discord.com/developers/topics/oauth2#state-and-security

	// generate cryptographically secure nonce to use as state
	// and store it in session memory
	const state = randomBytes(32).toString('hex');
	req.session.oauthState = state;

	// attach state query parameter to redirect url
	const redirectURL = addQueryParam(req.hexfall.redirectUrl, 'state', state);

	// save the session before redirecting
	req.session.save((err) => {
		if (err) {
			logError('failed to initiate oauth flow', err);
			return res.status(500).json('failed to initiate oauth flow');
		}

		return res.redirect(redirectURL);
	});
});

// user input: code
//     - safe to use without validation since we only use this through discord's api
//
// IMPORTANT: need to check the 'state' query parameter against the state stored
//            in session memory
AuthRouter.get('/redirect/discord/oauth/', checkState, loadDiscordUser(DISCORD_OAUTH_REDIRECT), async (req, res) => {

	try {
		// extract user attached to request by loadDiscordUser
		const { user } = req.hexfall;

		// check if user is registered
		const [discordUser] = await HexfallDb`
			select id, username
			from users
			where discord_id = ${user.id}
		`;

		// user is not registered, store user in session memory, and redirect user to
		// main page with a query parameter indicating a pending username registration
		if (!discordUser) {
			req.session.discordUser = { id: user.id };
			return res.redirect(addQueryParam(process.env.FRONTEND_URL, 'discord_register', 1));
		}

		// user is registered, start session
		await startSession(req, res, discordUser);

		// redirect user to main page
		return res.redirect(`${process.env.FRONTEND_URL}/`);

	} catch (err) {
		if (err.isSessionError) {
			logError('failed to start user session', err);
			return res.status(500).json('failed to start user session');
		}

		logError('failed to verify with discord oauth', err);
		return res.status(500).json('failed to verify with discord oauth');
	}
})

// user input: code
//     - safe to use without validation since we only use this through discord's api
//
// IMPORTANT: need to check the 'state' query parameter against the state stored
//            in session memory
//
// IMPORTANT: user must have an authenticated session
AuthRouter.get('/redirect/discord/bind_account/',
	requireSessionRedirect(addQueryParam(process.env.FRONTEND_URL, 'discord_bind', 'not_logged_in')),
	checkState, loadDiscordUser(DISCORD_BIND_REDIRECT), async (req, res) => {

		try {
			// find user in database
			const [user] = await HexfallDb`
				select discord_id
				from users
				where id = ${req.session.userId}
			`;

			// account deleted during session lifetime
			if (!user) {
				return res.redirect(addQueryParam(process.env.FRONTEND_URL, 'discord_bind', 'not_logged_in'));
			}

			// user already binded to a discord account
			if (user.discord_id) {
				return res.redirect(addQueryParam(process.env.FRONTEND_URL, 'discord_bind', 'already_bound'));
			}

			// bind user account to discord id
			const [bound] = await HexfallDb`
				update users set discord_id = ${req.hexfall.user.id}
				where id = ${req.session.userId} and discord_id is null
				returning id
			`;

			// user account was binded to a discord account in the time gap between the check and the update
			if (!bound) {
				return res.redirect(addQueryParam(process.env.FRONTEND_URL, 'discord_bind', 'already_bound'));
			}

			return res.redirect(addQueryParam(process.env.FRONTEND_URL, 'discord_bind', 'success'));

		} catch (err) {
			// the discord account is bound to a different user
			if (err.code == PG_UNIQUE_VIOLATION) {
				return res.redirect(addQueryParam(process.env.FRONTEND_URL, 'discord_bind', 'taken'));
			}

			logError('failed to bind user to discord account', err);
			return res.status(500).json('failed to bind user to discord account');
		}
});

// user input: username
AuthRouter.post('/register/discord/oauth/', authLimiter, validateCredentials({ isOauth: true }), async (req, res) => {

	// check if user has discord registration process pending
	// discordUser is only ever set from going through the discord redirect process
	if (!req.session.discordUser) {
		return res.status(400).json('bad request');
	}

	const { username } = req.body;

	try {
		// insert user
		const [user] = await HexfallDb`
			insert into users (username, discord_id)
			values (${username}, ${req.session.discordUser.id})
			returning id, username
		`;

		// start session
		await startSession(req, res, user);

		return res.status(201).json(`account created for ${username}, you have been automatically logged in`);

	} catch (err) {
		if (err.code == PG_UNIQUE_VIOLATION) {
			return res.status(409).json(`user already exists`);
		}

		if (err.isSessionError) {
			logError('account created but failed to start user session', err);
			return res.status(500).json('account created but failed to start user session');
		}

		logError('failed to create user account', err);
		return res.status(500).json('failed to create user account');
	}
});

// user input: NONE
AuthRouter.get('/session/', async (req, res) => {

	// no session, user is not logged in
	if(!req.session || !req.session.username) {
		clearUsernameCookie(res);
		return res.status(401).json('user is not logged in');
	}

	try {
		const [user] = await HexfallDb`
			select discord_id
			from users
			where id = ${req.session.userId}
		`;

		// account deleted during session lifetime
		if (!user) {
			clearUsernameCookie(res);
			return res.status(401).json('user is not logged in');
		}

		// session exists, ensure the cookie is attached
		setUsernameCookie(res, req.session.username);

		return res.json({
			userId:         req.session.userId,
			username:       req.session.username,
			discord_linked: Boolean(user.discord_id),
		});

	} catch (err) {
		logError('failed to fetch user session state', err);
		return res.status(500).json('failed to fetch user session state');
	}
});

export default AuthRouter;
