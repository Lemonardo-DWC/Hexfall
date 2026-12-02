
// Navigation header
import { useState } from 'react';
import AuthState from '@/component/auth/AuthState.jsx';
import '@/styles/navigation.css';

export default function NavHeader({ currentPage, setCurrentPage }) {
    const [menuOpen, setMenuOpen] = useState(false);

    function changePage(page) {
        setCurrentPage(page);
        setMenuOpen(false);
    }

    // Highlight the current page
    function getNavClass(page) {
        if (currentPage === page) {
            return "nav-button active";
        }

        return "nav-button";
    }

    return (
        <header id="nav-header">
            <div id="menu-container">
                <button
                    id="menu-button"
                    onClick={() => setMenuOpen(!menuOpen)}
                >
                    ☰ Menu
                </button>

                {menuOpen && (
                    <nav id="menu">
                        <button
                            id="game-link"
                            className={getNavClass('game')}
                            onClick={() => changePage('game')}
                        >Game</button>

                        <button
                            id="leaderboard-link"
                            className={getNavClass('leaderboard')}
                            onClick={() => changePage('leaderboard')}
                        >Leaderboard</button>

                        <button
                            id="profile-link"
                            className={getNavClass('profile')}
                            onClick={() => changePage('profile')}
                        >Profile</button>

                        <button
                            id="history-link"
                            className={getNavClass('history')}
                            onClick={() => changePage('history')}
                        >Result History</button>

                        <button
                            id="discord-app-install"
                            className="nav-button"
                            onClick={() => {
                                window.open('https://discord.com/oauth2/authorize?client_id=1570597951154421913');
                            }}
                        >Add to Discord</button>
                    </nav>
                )}
            </div>

            <h1 id="app-title">HEXFALL</h1>

            <AuthState />
        </header>
    );
}
