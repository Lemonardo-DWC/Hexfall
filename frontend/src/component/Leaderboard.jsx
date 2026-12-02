// Weekly leaderboard page
import { useState, useEffect } from 'react';
import { getLeaderboard } from '@/api/views.mjs';
import '@/styles/leaderboard.css';

export default function Leaderboard() {
    // Leaderboard data
    const [players, setPlayers] = useState([]);
    const [weekStart, setWeekStart] = useState(null);

    // Pagination
    const [page, setPage] = useState(1);
    const [hasNext, setHasNext] = useState(false);

    // Request state
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // Load leaderboard data
    useEffect(() => {
        let ignore = false;

        async function loadLeaderboard() {
            setLoading(true);
            setError("");

            try {
                const data = await getLeaderboard(page);

                if (ignore === true){
                    return;
                }

                setPlayers(data.entries);
                setWeekStart(data.week_start);
                setHasNext(data.has_next);

            } catch (err) {
                if (ignore === false) {
                    setError(err.message);
                }

            } finally {
                if (ignore === false) {
                    setLoading(false);
                }
            }
        }

        loadLeaderboard();

        return () => {
            ignore = true;
        };

    }, [page]);

    // Go to the previous page
    function previousPage() {
        if (page > 1) {
            setPage(page - 1);
        }
    }

    // Go to the next page
    function nextPage() {
        if (hasNext === true) {
            setPage(page + 1);
        }
    }

    // Set different colors for the top three players
    function getRankClass(rank) {
        if (rank === 1) {
            return "rank-gold";
        }

        if (rank === 2) {
            return "rank-silver";
        }

        if (rank === 3) {
            return "rank-bronze";
        }

        return "rank-normal";
    }

    return (
        <section id="leaderboard">
            <h2>Weekly Leaderboard</h2>

            {weekStart !== null && loading === false && error === "" && (
                <p id="leaderboard-week">Week starting: {weekStart}</p>
            )}
            {loading && <p>Loading leaderboard...</p>}
            {error !== "" && <p>{error}</p>}
            {loading === false && error === "" && players.length === 0 && (
                <p>No leaderboard results available yet.</p>
            )}

            {loading === false && error === "" && players.length > 0 && (
                <table>
                    <thead>
                        <tr>
                            <th>Rank</th>
                            <th>Player</th>
                            <th>Points</th>
                            <th>Games Played</th>
                        </tr>
                    </thead>

                    <tbody id="leaderboard-body">
                        {players.map(player => (
                            <tr key={player.user_id}>
                                <td className={getRankClass(player.rank)}>#{player.rank}</td>
                                <td>
                                    <div className="leaderboard-player">
                                        <img className="leaderboard-avatar" src={"/api/profile/" + player.user_id + "/avatar/"} alt="Player avatar"

                                        onError={event => {
                                            if (!event.target.src.endsWith("/images/default-avatar.png")) {
                                                event.target.src = "/images/default-avatar.png";
                                            }
                                        }}/>

                                        <span>{player.username}</span>
                                    </div>
                                </td>
                                <td>{player.total_points}</td>
                                <td>{player.games_played}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}

            <div id="leaderboard-controls">
                <button disabled={page === 1 || loading === true} onClick={previousPage}>Previous</button>
                <span>Page {page}</span>
                <button disabled={hasNext === false || loading === true || error !== ""} onClick={nextPage}>Next</button>
            </div>
        </section>
    );
}
