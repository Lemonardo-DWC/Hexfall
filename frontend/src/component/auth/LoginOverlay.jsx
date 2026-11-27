import { useState } from 'react';

import { useUser } from '@/context/UserContext.jsx';
import { useNotifier } from '@/context/NotifierContext.jsx';

import Overlay from '@/util/Overlay.jsx';

import { loginWithCredentials, registerWithCredentials, loginWithOauthDiscord } from '@/api/auth.mjs';

export default function LoginOverlay({ onClose, USERNAME_HINT, PASSWORD_HINT }) {

	// context hooks
	const { updateAuthState } = useUser();
	const { notifyError } = useNotifier();

	// credentials
	const [username, setUsername] = useState('');
	const [password, setPassword] = useState('');

	// close the login display
	function onSuccess() {
		onClose();
		updateAuthState();
	}

	// credential submission
	function handleSubmit(e) {
		e.preventDefault();
		
		const authAction = e.nativeEvent.submitter.value;

		if (authAction === 'Login') {
			return loginWithCredentials(username, password, onSuccess, notifyError);
		}

		if (authAction === 'Register') {
			return registerWithCredentials(username, password, onSuccess, notifyError);
		}
	}

	return (
	<Overlay onClose={onClose}>
		<form className="card" id="auth-card" onSubmit={handleSubmit}>
			<h2 className="overlay-card-title">Log In / Register</h2>

			<div className="informative-prompt">{USERNAME_HINT} {PASSWORD_HINT}</div>

			<div className="input-field">
				<label htmlFor="auth-username-field">Username:</label>
				<input
					type="text"
					id="auth-username-field"
					autoComplete="username"
					autoFocus
					required
					value={username}
					onChange={(e) => setUsername(e.target.value)}
				/>
			</div>

			<div className="input-field">
				<label htmlFor="auth-password-field">Password:</label>
				<input
					type="password"
					id="auth-password-field"
					autoComplete="current-password"
					required
					value={password}
					onChange={(e) => setPassword(e.target.value)}
				/>
			</div>

			<div className="card-buttons">
				<input type="submit" value="Login" />
				<input type="submit" value="Register" />
				<button type="button" id="button-oauth-discord" onClick={loginWithOauthDiscord}>Continue with Discord</button>
				<button type="button" onClick={onClose}>Cancel</button>
			</div>
		</form>

	</Overlay>
	);
}
