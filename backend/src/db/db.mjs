// database stuff

import 'dotenv/config';
import postgres from 'postgres';

// postgres error codes
export const PG_UNIQUE_VIOLATION = '23505';

// database
const HexfallDb = postgres({
	host:     process.env.DB_HOST,
	port:     process.env.DB_PORT,
	database: process.env.DB_NAME,
	username: process.env.DB_USER,
	password: process.env.DB_PASSWORD,
});

export default HexfallDb;
