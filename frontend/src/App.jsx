import { useState } from 'react';
import NavHeader from '@/component/NavHeader.jsx';
import Game from '@/component/Game.jsx';
import Leaderboard from '@/component/Leaderboard.jsx';
import Profile from '@/component/Profile.jsx';
import ResultHistory from '@/component/ResultHistory.jsx';

export default function App() {
    const [currentPage, setCurrentPage] = useState('game');

    return (
        <>
            <NavHeader setCurrentPage={setCurrentPage} />

            <main>
				{currentPage === 'game' && <Game />}
                {currentPage === 'leaderboard' && (<Leaderboard />)}
				{currentPage === 'profile' && <Profile />}
				{currentPage === 'history' && <ResultHistory />}
            </main>
        </>
    );
}
