// user notifications

import { createOverlay } from './overlay.mjs';

// error notifier
export function notifyError(msg) {
	const { overlay } = createOverlay(`
		<div class="card" id="error-card">
			<div>An error has occurred:</div>
			<div class="error-message"></div>
			<button type="button" data-close>Ok</button>
		</div>
	`, 'error-overlay');

	overlay.querySelector('.error-message').textContent = msg;
}
