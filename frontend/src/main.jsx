// app root

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import NotifierProvider from '@/context/NotifierContext.jsx';
import UserProvider from '@/context/UserContext.jsx';

import App from '@/App.jsx';

import '@/temp/style.css';

// mounting the app
createRoot(document.querySelector('#root')).render(
	<StrictMode>
		<NotifierProvider>
		<UserProvider>
			<App />
		</UserProvider>
		</NotifierProvider>
	</StrictMode>
);
