// provides access to current user states

import { createContext, useContext, useState, useEffect } from 'react';

import parseUserCookie from '@/util/userCookie.mjs';
import { getSession } from '@/api/auth.mjs';

const UserContext = createContext(null);

export default function UserProvider({ children }) {

	// username string
	const [currentUser, setCurrentUser] = useState(() => parseUserCookie());

	// indicates if the current user has binded a discord account
	const [discordLinked, setDiscordLinked] = useState(null);

	// update user auth state based on user session in backend
	const updateAuthState = () => getSession(
		(user) => {                              // user session exists
			setCurrentUser(user.username);
			setDiscordLinked(user.discord_linked);
		},
		() => {                                  // user session doesn't exist
			setCurrentUser(null);
			setDiscordLinked(null);
		},
	);

	// ensure user auth state is consistent with backend
	useEffect(() => {
		updateAuthState();
	}, []);

	return (
	<UserContext value={{ currentUser, discordLinked, updateAuthState }}>
		{children}
	</UserContext>
	);
}

// { currentUser, discordLinked, updateAuthState }
export function useUser() {
	return useContext(UserContext);
}
