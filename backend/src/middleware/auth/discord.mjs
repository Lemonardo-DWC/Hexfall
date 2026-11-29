import 'dotenv/config';
import axios from 'axios';

import { logError } from '#root/util/logger.mjs';

// middleware factory to load discord user for a particular redirect url
export function loadDiscordUser(redirectUrl) {

	return async (req, res, next) => {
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
				redirect_uri: redirectUrl,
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

			// attach user to request for later processing
			req.hexfall.user = userResponse.data;

			next();

		} catch (err) {
			logError('failed to load discord user', err);
			return res.status(500).json('failed to load discord user');
		}
	}
}

// attaches to the request a redirect url based on indicated action; reject on unrecognized action
export function processAction(req, res, next) {
	const { action } = req.params;

	// attach redirect url to request for endpoint to use
	switch (action) {
	case "oauth":
		req.hexfall.redirectUrl = process.env.DISCORD_OAUTH_URL;
		break;
	case "bind_account":
		req.hexfall.redirectUrl = process.env.DISCORD_BIND_URL;
		break;
	default:
		return res.status(400).json('bad request');
	}

	next();
}
