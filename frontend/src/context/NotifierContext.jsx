// user error notifications

import { createContext, useContext, useState } from 'react';

import Overlay from '@/util/Overlay.jsx';

const NotifierContext = createContext(null);

export default function NotifierProvider({ children }) {

	// show error for non-empty errorMsg
	const [errorMsg, setErrorMsg] = useState(null);

	// notifier hooks
	const notifyError = (msg) => setErrorMsg(msg);
	const close = () => setErrorMsg(null);

	return (
	<NotifierContext value={{notifyError}}>
		{children}

		{errorMsg !== null && (
			<Overlay extraClasses='error-overlay' onClose={close}>
				<div className='card'>
					<h2 className='overlay-card-title'>An error has occurred</h2>
					<div className='error-message'>{errorMsg}</div>
					<button type='button' onClick={close}>Ok</button>
				</div>
			</Overlay>
		)}
	</NotifierContext>
	);
}

// { notifyError }
export function useNotifier() {
	return useContext(NotifierContext);
}
