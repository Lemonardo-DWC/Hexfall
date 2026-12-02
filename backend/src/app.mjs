// app entry point

import 'dotenv/config';
import { createServer } from 'node:http';
import express from 'express';
import session from 'express-session';
import connectPgSimple from 'connect-pg-simple';

// internal imports //////////////////////////////

import { logRequest } from './util/logger.mjs';

import AuthRouter from './routers/auth.mjs';
import ProfileRouter from './routers/profile.mjs';
import GameRouter from './routers/game.mjs';
import ViewRouter from './routers/views.mjs';
import DiscordRouter from './routers/discord.mjs';

//////////////////////////////////////////////////

const PORT = 3000;
const app = express();
const pgSession = connectPgSimple(session);

app.set("trust proxy", 2);

// discord router
app.use('/api/discord/', DiscordRouter);
	// SPECIAL CASE: needs the raw body for signature checks

app.use(express.json())
app.use(express.urlencoded({ extended: false }));

app.use(session({
	store: new pgSession({
		conObject: {
			user:     process.env.DB_USER,
			password: process.env.DB_PASSWORD,
			host:     process.env.DB_HOST,
			port:     process.env.DB_PORT,
			database: process.env.DB_NAME,
		},
		createTableIfMissing: true,
	}),
	secret: process.env.SESSION_SECRET, // DONT FORGET
	resave: false,
	saveUninitialized: false,
	cookie: {
		httpOnly: true,
		sameSite: 'lax',
		secure: process.env.NODE_ENV == "production", // only set secure flag with https in prod
		maxAge: 1000 * 60 * 60 * 24 * 7, // one week in milliseconds
	}
}));

// backend request logger for auditing
app.use('/', logRequest);

// custom namespace for passing data through middlewares to avoid collisions
app.use('/', (req, res, next) => {
	req.hexfall = {};
	next();
});

/////////////////////////////////////////////////////////////////

// authentication router
app.use('/api/auth/', AuthRouter);

// profile router
app.use('/api/profile/', ProfileRouter);

// game router
app.use('/api/game/', GameRouter);

// view router
app.use('/api/views/', ViewRouter);

/////////////////////////////////////////////////////////////////

export const server = createServer(app).listen(PORT, function (err) {
	if (err) console.log(err);
	else console.log("HTTP server on http://localhost:%s", PORT);
});
