// user notifications
//
// errors sit above messages when both are open

import { createContext, useContext, useState } from 'react';

import Overlay from '@/util/Overlay.jsx';

const NotifierContext = createContext(null);

export default function NotifierProvider({ children }) {

	// show notification for non-empty messages
	const [errorMsg, setErrorMsg] = useState(null);
	const [message, setMessage] = useState(null);

	// notifier hooks
	const notifyError = (msg) => setErrorMsg(msg);
	const notifyMessage = (msg) => setMessage(msg);

	const closeError = () => setErrorMsg(null);
	const closeMessage = () => setMessage(null);

	return (
	<NotifierContext value={{ notifyError, notifyMessage }}>
		{children}

		{message !== null && (
			<Overlay extraClasses='message-overlay' onClose={closeMessage}>
				<div className='card'>
					<h2 className='overlay-card-title'>Notice</h2>
					<div className='notification-message'>{message}</div>
					<button type='button' onClick={closeMessage}>Ok</button>
				</div>
			</Overlay>
		)}

		{errorMsg !== null && (
			<Overlay extraClasses='error-overlay' onClose={closeError}>
				<div className='card'>
					<h2 className='overlay-card-title'>An error has occurred</h2>
					<div className='error-message'>{errorMsg}</div>
					<button type='button' onClick={closeError}>Ok</button>
				</div>
			</Overlay>
		)}
	</NotifierContext>
	);
}

// { notifyError, notifyMessage }
export function useNotifier() {
	return useContext(NotifierContext);
}
