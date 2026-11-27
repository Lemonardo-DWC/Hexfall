// get current user from cookie
// note that this function is synchronous
function parseUserCookie() {
	const value = document.cookie
		.split('; ')
		.find((cookie) => cookie.startsWith('username='))
		?.split('=')[1];

	if (!value) return null;

	return decodeURIComponent(value);
}

export default parseUserCookie;
