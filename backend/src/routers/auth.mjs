// auth endpoints
//
// IMPORTANT: endpoints assume user inputs have already been
//            processed by middleware and are safe to use directly

import 'dotenv/config';
import express from 'express';
import { compare, hash } from 'bcrypt';
import axios from 'axios';
import { randomBytes } from 'node:crypto';

import HexfallDb, { PG_UNIQUE_VIOLATION } from '#root/db/db.mjs';
import { logError } from '#root/util/logger.mjs';
import { addQueryParam } from '#root/util/url.mjs';

import {
	startSession,
	endSession,
	setUsernameCookie,
	clearUsernameCookie,
} from '#root/util/sessions.mjs';

import validateCredentials from '#root/middleware/auth/credentials.mjs';
import checkState from '#root/middleware/auth/state.mjs';

const AuthRouter = express.Router();

const SALT_ROUNDS = 10;

// user inputs: username, password
AuthRouter.post('/register/', validateCredentials({ isOauth: false }), async (req, res) => {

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
AuthRouter.post('/login/', validateCredentials({ isOauth: false }), async (req, res) => {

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

// user inputs: NONE
AuthRouter.get('/init_oauth/discord/', (req, res) => {
	// see this link for detailed explaination:
	// https://docs.discord.com/developers/topics/oauth2#state-and-security

	// generate cryptographically secure nonce to use as state
	// and store it in session memory
	const state = randomBytes(32).toString('hex');
	req.session.oauthState = state;

	// attach state to query parameters
	const redirectURL = addQueryParam(process.env.DISCORD_OAUTH_URL, 'state', state);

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
AuthRouter.get('/redirect/discord/oauth/', checkState, async (req, res) => {
	const { code, error } = req.query;

	if (!code || error) {
		return res.redirect(`${process.env.FRONTEND_URL}/`);
	}

	try {
		// exchange req.query.code for user access token to make requests
		// on user's behalf; the token is needed to fetch their discord id
		const data = {
			client_id:     process.env.DISCORD_CLIENT_ID,
			client_secret: process.env.DISCORD_CLIENT_SECRET,
			grant_type: 'authorization_code',
			code: code,
			redirect_uri: `${process.env.BACKEND_URL}/api/auth/redirect/discord/oauth`,
		};

		/* response structure:
		{
			"access_token": "6qrZcUqja7812RVdnEKjpzOL4CvHBFG",
			"token_type": "Bearer",
			"expires_in": 604800,
			"refresh_token": "D43f5y0ahjqew82jZ4NViEr2YafMKhue",
			"scope": "identify"
		}
		*/
		const tokenResponse = await axios.post(process.env.DISCORD_TOKEN_URL, data, {
			headers: { 'content-type': 'application/x-www-form-urlencoded' },
		});

		// get user object, need its id to identify users using discord oauth

		/* response structure:
			https://docs.discord.com/developers/resources/user#user-object
		*/
		const userResponse = await axios.get(process.env.DISCORD_CURRENT_USER_URL, {
			headers: { 'Authorization': `${tokenResponse.data.token_type} ${tokenResponse.data.access_token}` },
		});

		const user = userResponse.data;

		// check if user is registered
		const [discordUser] = await HexfallDb`
			select id, username
			from users
			where discord_id = ${user.id}
		`;

		// user is not registered, store user in session memory, and redirect user to
		// page main page with a query parameter indicating a pending username registration
		if (!discordUser) {
			req.session.discordUser = { id: user.id };
			return res.redirect(`${process.env.FRONTEND_URL}/?discord_register=1`);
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

// user input: username
AuthRouter.post('/register/discord/oauth/', validateCredentials({ isOauth: true }), async (req, res) => {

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
AuthRouter.get('/session/', (req, res) => {

	// no session, user is not logged in
	if(!req.session || !req.session.username) {
		clearUsernameCookie(res);
		return res.status(401).json('user is not logged in');
	}

	// session exists, ensure the cookie is attached
	setUsernameCookie(res, req.session.username);
	return res.json({ userId: req.session.userId, username: req.session.username });
});

export default AuthRouter;
