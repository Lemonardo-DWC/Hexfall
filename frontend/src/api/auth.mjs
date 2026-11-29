import axios from 'axios';

import makeRequest from './request.mjs';

export function registerWithCredentials(username, password, onSuccess, onFail) {
	return makeRequest(() => axios.post('/api/auth/register/', { username, password }), onSuccess, onFail);
}

export function loginWithCredentials(username, password, onSuccess, onFail) {
	return makeRequest(() => axios.post('/api/auth/login/', { username, password }), onSuccess, onFail);
}

export function logout(onSuccess, onFail) {
	return makeRequest(() => axios.delete('/api/auth/logout/'), onSuccess, onFail);
}

// OAuth needs a full page navigation to discord.com and back, so this can't be an axios request
export function loginWithOauthDiscord() {
	window.location.href = '/api/auth/init_oauth/discord/oauth/';
}

export function registerWithOauthDiscord(username, onSuccess, onFail) {
	return makeRequest(() => axios.post('/api/auth/register/discord/oauth/', { username }), onSuccess, onFail);
}

export function getSession(onSuccess, onFail) {
	return makeRequest(() => axios.get('/api/auth/session/'), onSuccess, onFail);
}
