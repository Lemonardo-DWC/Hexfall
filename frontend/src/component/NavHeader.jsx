// navigation header

import { useState } from 'react';
import AuthState from '@/component/auth/AuthState.jsx';

export default function NavHeader({ setCurrentPage }) {
    const [menuOpen, setMenuOpen] = useState(false);

    function changePage(page) {
        setCurrentPage(page);
        setMenuOpen(false);
    }

    return (
        <>
            <header>
                <button id="menu-button" onClick={() => setMenuOpen(!menuOpen)}>Menu</button>

                <h1>Hexfall</h1>
                <AuthState />
            </header>

            {menuOpen && (
                <nav id="menu">
                    <button
                        id="game-link"
                        onClick={() => changePage('game')}
                    >
                        Game
                    </button>

                    <button
                        id="leaderboard-link"
                        onClick={() => changePage('leaderboard')}
                    >
                        Leaderboard
                    </button>

                    <button
                        id="profile-link"
                        onClick={() => changePage('profile')}
                    >
                        Profile
                    </button>

                    <button
                        id="history-link"
                        onClick={() => changePage('history')}
                    >
                        Result History
                    </button>

			  <button
			  	id="discord-app-install"
				onClick={() => {window.open('https://discord.com/oauth2/authorize?client_id=1570597951154421913')}}
			  >
			  	Add to Discord
			  </button>
                </nav>
            )}
        </>
    );
}
