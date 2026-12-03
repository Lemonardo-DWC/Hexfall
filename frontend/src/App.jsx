import { useState } from 'react';
import { useUser } from '@/context/UserContext.jsx';

import NavHeader from '@/component/NavHeader.jsx';
import Game from '@/component/Game.jsx';
import Leaderboard from '@/component/Leaderboard.jsx';
import Profile from '@/component/Profile.jsx';
import ResultHistory from '@/component/ResultHistory.jsx';
import AuthState from '@/component/auth/AuthState.jsx';
import '@/styles/welcome.css';

export default function App() {
    const [currentPage, setCurrentPage] = useState('game');
    const user = useUser();

    // Display the welcome page before login
    if (!user.currentUser) {
        return (
            <div id="welcome-page">
                <h1>Hexfall</h1>
                <p id="welcome-description">Claim your territory. Plan your attack.</p>
                <AuthState />
            </div>
        );
    }

    // Display the main application after login
    return (
        <>
            <NavHeader currentPage={currentPage} setCurrentPage={setCurrentPage} />

            <main>
                {currentPage === 'game' && <Game />}
                {currentPage === 'leaderboard' && <Leaderboard />}
                {currentPage === 'profile' && <Profile setCurrentPage={setCurrentPage} />}
                {currentPage === 'history' && <ResultHistory />}
            </main>
        </>
    );
}