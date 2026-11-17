import 'dotenv/config';
import { createServer } from 'http';
import express from 'express';
import session from 'express-session';
import { compare, hash } from 'bcrypt';

// internal imports //////////////////////////////

import AuthRouter from './routers/auth.mjs';

//////////////////////////////////////////////////

const PORT = 3000;
const app = express();

app.use(express.json())
app.use(express.urlencoded({ extended: false }));

app.set("trust proxy", 2);

app.use(session({
	secret: process.env.SESSION_SECRET, // DONT FORGET
	resave: false,
	saveUninitialized: true,
	cookie: {
		httpOnly: true,
		sameSite: 'lax',
		secure: process.env.NODE_ENV == "production", // only set secure flag with https in prod
	}
}))

/////////////////////////////////////////////////////////////////

// serving frontend files TODO
// if (process.env.NODE_ENV=="development") app.use(express.static("../../frontend/src"));

// authentication router
app.use('/api/auth/', AuthRouter);

/////////////////////////////////////////////////////////////////

export const server = createServer(app).listen(PORT, function (err) {
	if (err) console.log(err);
	else console.log("HTTP server on http://localhost:%s", PORT);
});
