// provides access to current user states

import { createContext, useContext, useState } from 'react';

import parseUserCookie from '@/util/userCookie.mjs';

const UserContext = createContext(null);

export default function UserProvider({ children }) {

	// username string
	const [currentUser, setCurrentUser] = useState(() => parseUserCookie());

	// update user auth state based on cookie set by backend
	function updateAuthState() {
		setCurrentUser(parseUserCookie());
	}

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
