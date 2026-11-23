// backend logger functions

import formatTimeString from '#root/util/timeFormatter.mjs';

// "[time] - <REQUEST METHOD> - <REQUEST PATH>"
export function logRequest(req, res, next) {
	const time = formatTimeString(Date.now());
	console.log(`[${time}] - ${req.method} - ${req.path}`);
	next();
}

// "[ERROR] - [time] - error - description"
export function logError(msg, err) {
	const time = formatTimeString(Date.now());
	console.log(`[ERROR] - [${time}] - ${err} - ${msg}`);
}
