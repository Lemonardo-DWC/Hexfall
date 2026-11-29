// auth state component

import { useState, useEffect } from 'react';

import { useUser } from '@/context/UserContext.jsx';
import { useNotifier } from '@/context/NotifierContext.jsx';

import LoginOverlay from '@/component/auth/LoginOverlay.jsx';
import DiscordRegisterOverlay from '@/component/auth/DiscordRegisterOverlay.jsx';

import { logout, bindWithOauthDiscord } from '@/api/auth.mjs';

const USERNAME_HINT = 'Username must be alphanumerical and between 3-32 characters.';
const PASSWORD_HINT = 'Password must be at least 8 characters.';

// values the backend reports back in 'discord_bind' after
// an account binding attempt
const BIND_MESSAGES = {
	success:       'Your Discord account has been linked.',
	already_bound: 'This account is already linked to a Discord account.',
	taken:         'That Discord account is already linked to another user.',
	not_logged_in: 'You need to be logged in to link a Discord account.',
};

export default function AuthState() {

	// context hooks
	const { currentUser, discordLinked, updateAuthState } = useUser();
	const { notifyError, notifyMessage } = useNotifier();

	// display options
	const [displayLogin, setDisplayLogin] = useState(false);
	const [discordRegister, setDiscordRegister] = useState(hasPendingDiscordRegistration());

	// report the result of an account binding attempt;
	// the backend reports the result in the query string after redirecting
	useEffect(() => {
		const result = getDiscordBindResult();

		if (!result) return;

		// remove .../?discord_bind=<result> from url
		history.replaceState(null, '', window.location.pathname);

		const message = BIND_MESSAGES[result];

		// unrecognized result
		if (!message) return;

		if (result === 'success') {
			notifyMessage(message);
			return;
		}

		notifyError(message);
	}, []);

	// auth button behaviour
	function handleAuthButton() {
		if (currentUser) {
			return logout(updateAuthState, notifyError);
		}

		setDisplayLogin(true);
	}

	return (
	<div id='auth-state-area'>
		{currentUser ? (
			<div id='auth-state-text'>{`Logged in as: ${currentUser}`}</div>
		) : ''}

		{currentUser && discordLinked === false ? (
			<button id='discord-bind-button' onClick={bindWithOauthDiscord}>Link Discord</button>
		) : ''}

		<button id='auth-state-button' onClick={handleAuthButton}>
			{currentUser ? 'Logout' : 'Login / Register'}
		</button>

		{displayLogin ?
			(<LoginOverlay
				onClose={() => setDisplayLogin(false)}
				USERNAME_HINT={USERNAME_HINT}
				PASSWORD_HINT={PASSWORD_HINT}
			/>) : ''
		}

		{discordRegister ?
			(<DiscordRegisterOverlay
				onClose={() => setDiscordRegister(false)}
				USERNAME_HINT={USERNAME_HINT}
			/>) : ''
		}
	</div>
	);
}

// checks if in process of registration with discord
function hasPendingDiscordRegistration() {
	return new URLSearchParams(window.location.search).has('discord_register');
}

// outcome of a discord account binding attempt, null when missing
function getDiscordBindResult() {
	return new URLSearchParams(window.location.search).get('discord_bind');
}
