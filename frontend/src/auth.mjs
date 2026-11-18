import parseUserCookie from './util/userCookie.mjs';
import { getCurrentUser, setCurrentUser } from './context/userState.mjs';
import { notifyError } from './util/notifier.mjs';
import { createOverlay } from './util/overlay.mjs';
import {
	registerWithCredentials,
	loginWithCredentials,
	loginWithOauthDiscord,
	registerWithOauthDiscord,
	logout,
} from './api/auth.mjs';

const authStateText = document.querySelector('#auth-state-text');
const authStateButton = document.querySelector('#auth-state-button');

const USERNAME_HINT = 'Username must be alphanumerical and between 3-32 characters.';
const PASSWORD_HINT = 'Password must be at least 8 characters.';

// call once from main.mjs
export function initAuth() {
	updateAuthState();
	checkPendingDiscordRegistration();

	authStateButton.addEventListener('click', function () {
		if (getCurrentUser()) {
			return logout(updateAuthState, notifyError);
		}

		displayLoginOverlay();
	});
}

// reads the username cookie the backend sets on login and clears on logout
export function updateAuthState() {
	const username = parseUserCookie();
	setCurrentUser(username);

	authStateText.hidden = !username;
	authStateText.textContent = username ? `Logged in as: ${username}` : '';
	authStateButton.textContent = username ? 'Logout' : 'Login / Register';
}

function displayLoginOverlay() {
	const { overlay, close } = createOverlay(`
		<form class="card" id="auth-card">
			<h2 class="overlay-card-title">Log In / Register</h2>

			<div class="informative-prompt">${USERNAME_HINT} ${PASSWORD_HINT}</div>

			<div class="input-field">
				<label for="auth-username-field">Username:</label>
				<input type="text" id="auth-username-field" autocomplete="username" required />
			</div>

			<div class="input-field">
				<label for="auth-password-field">Password:</label>
				<input type="password" id="auth-password-field" autocomplete="current-password" required />
			</div>

			<div class="card-buttons">
				<input type="submit" value="Login" />
				<input type="submit" value="Register" />
				<button type="button" id="button-oauth-discord">Continue with Discord</button>
				<button type="button" data-close>Cancel</button>
			</div>
		</form>
	`);

	const authCard = overlay.querySelector('#auth-card');

	// close only on success, so a typo doesn't wipe what the user entered
	function onSuccess() {
		close();
		updateAuthState();
	}

	authCard.addEventListener('submit', function (e) {
		e.preventDefault();

		const username = authCard.querySelector('#auth-username-field').value;
		const password = authCard.querySelector('#auth-password-field').value;

		if (e.submitter.value === 'Login') {
			return loginWithCredentials(username, password, onSuccess, notifyError);
		}

		if (e.submitter.value === 'Register') {
			return registerWithCredentials(username, password, onSuccess, notifyError);
		}
	});

	overlay.querySelector('#button-oauth-discord').addEventListener('click', loginWithOauthDiscord);

	authCard.querySelector('#auth-username-field').focus();
}

// the backend redirects new Discord users to /?discord_register=1
function checkPendingDiscordRegistration() {
	const params = new URLSearchParams(window.location.search);
	if (!params.has('discord_register')) return;

	// remove the query string so a refresh doesn't reopen the overlay
	history.replaceState(null, '', window.location.pathname);

	displayDiscordUsernameOverlay();
}

function displayDiscordUsernameOverlay() {
	const { overlay, close } = createOverlay(`
		<form class="card" id="discord-username-card">
			<h2 class="overlay-card-title">Choose a Username</h2>

			<div class="informative-prompt">
				Your Discord account isn't linked to a Hexfall account yet. ${USERNAME_HINT}
			</div>

			<div class="input-field">
				<label for="discord-username-field">Username:</label>
				<input type="text" id="discord-username-field" required />
			</div>

			<div class="card-buttons">
				<input type="submit" value="Create Account" />
				<button type="button" data-close>Cancel</button>
			</div>
		</form>
	`);

	const card = overlay.querySelector('#discord-username-card');

	card.addEventListener('submit', function (e) {
		e.preventDefault();

		const username = card.querySelector('#discord-username-field').value;

		registerWithOauthDiscord(username, function () {
			close();
			updateAuthState();
		}, notifyError);
	});

	card.querySelector('#discord-username-field').focus();
}
