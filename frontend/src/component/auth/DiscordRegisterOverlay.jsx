import { useState } from 'react';

import { useUser } from '@/context/UserContext.jsx';
import { useNotifier } from '@/context/NotifierContext.jsx';

import Overlay from '@/util/Overlay.jsx';

import { registerWithOauthDiscord } from '@/api/auth.mjs';

export default function DiscordRegisterOverlay({ onClose, USERNAME_HINT }) {

	// context hooks
	const { updateAuthState } = useUser();
	const { notifyError } = useNotifier();

	// username
	const [username, setUsername] = useState('');

	function closeDiscordOverlay() {

		// remove .../?discord_register=1 from url
		history.replaceState(null, '', window.location.pathname);

		onClose();
		updateAuthState();
	}

	function handleSubmit(e) {
		e.preventDefault();

		registerWithOauthDiscord(username, closeDiscordOverlay, notifyError);
	}

	return (
	<Overlay onClose={closeDiscordOverlay}>
		<form className="card" id="discord-username-card" onSubmit={handleSubmit}>
			<h2 className="overlay-card-title">Choose a Username</h2>

			<div className="informative-prompt">
				A username is required to finish registration. {USERNAME_HINT}
			</div>

			<div className="input-field">
				<label htmlFor="discord-username-field">Username:</label>
				<input
					type="text"
					id="discord-username-field"
					autoFocus
					required
					value={username}
					onChange={(e) => setUsername(e.target.value)}
				/>
			</div>

			<div className="card-buttons">
				<input type="submit" value="Create Account" />
				<button type="button" onClick={closeDiscordOverlay}>Cancel</button>
			</div>
		</form>
	</Overlay>
	);
}
