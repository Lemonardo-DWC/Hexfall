// backend logger functions

// "[ERROR] - description - error - time"
export function logError(msg, err) {
	console.log(`[ERROR] - ${msg} - ${err} - ${Date.now()}`);
}
