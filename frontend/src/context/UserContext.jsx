// provides access to current user states

import { createContext, useContext, useState, useEffect } from 'react';

import parseUserCookie from '@/util/userCookie.mjs';
import { getSession } from '@/api/auth.mjs';

const UserContext = createContext(null);

export default function UserProvider({ children }) {

	// username string
	const [currentUser, setCurrentUser] = useState(() => parseUserCookie());

	// update user auth state based on user session in backend
	const updateAuthState = () => getSession(
		(user) => setCurrentUser(user.username), // user session exists
		() => setCurrentUser(null),              // user session doesn't exist
	);

	// ensure user auth state is consistent with backend
	useEffect(() => {
		updateAuthState();
	}, []);

	return (
	<UserContext value={{ currentUser, updateAuthState }}>
		{children}
	</UserContext>
	);
}

// { currentUser, updateAuthState }
export function useUser() {
	return useContext(UserContext);
}
