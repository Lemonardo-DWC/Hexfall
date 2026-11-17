// auth endpoints
//
// IMPORTANT: endpoints assume user inputs have already been
//            processed and are safe to use directly

import 'dotenv/config';
import express from 'express';
import session from 'express-session';
import { compare, hash } from 'bcrypt';
import axios from 'axios';

import HexfallDb, { PG_UNIQUE_VIOLATION } from '#root/db/db.mjs';
import { logError } from '#root/util/logger.mjs';
import { startSession, endSession } from '#root/util/sessions.mjs';
import validateCredentials from '#root/middleware/auth/credentials.mjs';

const AuthRouter = express.Router();

const SALT_ROUNDS = 10;

// user inputs: username, password
AuthRouter.post('/register/', validateCredentials({ isOauth: false }), async (req, res) => {

	const { username } = req.body;
	const { password } = req.body;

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
AuthRouter.post('/login/', validateCredentials({ isOauth: false }), async (req, res) => {

	const { username } = req.body;
	const { password } = req.body;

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

// user inputs: NONE
AuthRouter.get('/init_oauth/discord/', async (req, res) => {

	return res.redirect(process.env.DISCORD_OAUTH_URL);

});

// user input: code
//     - safe to use without validation since we only use this through discord's api
//
// discord oauth redirect; TODO: implement use of state parameter for security
AuthRouter.get('/redirect/discord/', async (req, res) => {
	const { code, error } = req.query;

	if (!code || error) {
		return res.redirect(`${process.env.DEV_FRONTEND_DOMAIN}/login`);
	}

	try {
		// exchange for user access token to make requests on user's behalf
		// need this to fetch their discord id
		//
		// TODO: to update redirect uri in production:
		//             `https://${process.env.DOMAIN}/api/auth/redirect/discord/`
		const data = {
			client_id: process.env.DISCORD_CLIENT_ID,
			client_secret: process.env.DISCORD_CLIENT_SECRET,
			grant_type: 'authorization_code',
			code: code,
			redirect_uri: `${process.env.DEV_BACKEND_DOMAIN}/api/auth/redirect/discord/`,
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
		{
			application: partial application object,
			scopes: string[],
			expires: ISO8601 timestamp,
			user: user object
		}

		user structure: https://docs.discord.com/developers/resources/user#user-object
		*/
		const userResponse = await axios.get(process.env.DISCORD_CURRENT_USER_URL, {
			headers: { 'Authorization': `Bearer ${tokenResponse.data.access_token}` },
		});

		const { user } = userResponse.data;

		// check if user is registered
		const [discordUser] = await HexfallDb`
			select username
			from users
			where discord_id = ${user.id}
		`;

		// user is not registered, store user in session memory, and redirect user to
		// page for them to set a username and register
		if (!discordUser) {
			req.session.discordUser = { id: user.id };
			// TODO: to update this when the page is ready and also update again in production
			return res.redirect(`${process.env.DEV_FRONTEND_DOMAIN}/discord_oauth/register`);
		}

		// user is registered, start session
		startSession(req, res, discordUser);

		// redirect user to main page
		return res.redirect(`${process.env.DEV_FRONTEND_DOMAIN}/`);

	} catch (err) {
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

export default AuthRouter;
