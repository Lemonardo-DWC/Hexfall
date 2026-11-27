// auth state component

import { useState } from 'react';

import { useUser } from '@/context/UserContext.jsx';
import { useNotifier } from '@/context/NotifierContext.jsx';

import LoginOverlay from '@/component/auth/LoginOverlay.jsx';
import DiscordRegisterOverlay from '@/component/auth/DiscordRegisterOverlay.jsx';

import { logout } from '@/api/auth.mjs';

const USERNAME_HINT = 'Username must be alphanumerical and between 3-32 characters.';
const PASSWORD_HINT = 'Password must be at least 8 characters.';

export default function AuthState() {

	// context hooks
	const { currentUser, updateAuthState } = useUser();
	const { notifyError } = useNotifier();

	// display options
	const [displayLogin, setDisplayLogin] = useState(false);
	const [discordRegister, setDiscordRegister] = useState(hasPendingDiscordRegistration());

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
