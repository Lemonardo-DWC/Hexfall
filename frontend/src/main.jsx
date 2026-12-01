// app root
import '@/styles/style.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import NotifierProvider from '@/context/NotifierContext.jsx';
import UserProvider from '@/context/UserContext.jsx';

import App from '@/App.jsx';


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
