// Display the results of a resolved game
import { useState, useEffect } from 'react';
import Overlay from '@/util/Overlay.jsx';
import { getGameDetails, getMyGameResult } from '@/api/game.mjs';
import { useUser } from '@/context/UserContext.jsx';
import GameReplay from '@/component/GameReplay.jsx';

export default function GameResults({ game, onClose }) {
    const user = useUser();

    const [details, setDetails] = useState(null);
    const [myResult, setMyResult] = useState(null);

    const [loading, setLoading] = useState(true);
    const [myLoading, setMyLoading] = useState(false);

    const [error, setError] = useState("");
    const [myError, setMyError] = useState("");

    // Load game details and personal result
    useEffect(() => {
        let ignore = false;

        setDetails(null);
        setMyResult(null);
        setLoading(true);
        setMyLoading(false);
        setError("");
        setMyError("");

        getGameDetails(
            game.game_id,
            (data) => {
                if (ignore === true) {
                    return;
                }

                setDetails(data);
                setLoading(false);
            },
            (error) => {
                if (ignore === true) {
                    return;
                }

                setError(error);
                setLoading(false);
            }
        );

        // Only request personal results if the user played
        if (user.currentUser && game.my_total_points !== null) {
            setMyLoading(true);

            getMyGameResult(
                game.game_id,
                (data) => {
                    if (ignore === true) {
                        return;
                    }

                    setMyResult(data);
                    setMyLoading(false);
                },
                (error) => {
                    if (ignore === true) {
                        return;
                    }

                    setMyError(error);
                    setMyLoading(false);
                }
            );
        }

        return () => {
            ignore = true;
        };

    }, [game, user.currentUser]);

    return (
        <Overlay onClose={onClose} extraClasses="game-results-overlay">
            <div className="card game-results-card">
                <h2>Game Results</h2>
                <p>{game.game_date}</p>

                {loading && <p>Loading game results...</p>}
                {error !== "" && <p>{error}</p>}
                {details !== null && (
                    <div>
                        <p>Participants: {details.participant_count}</p>
                        <h3>Daily Standings</h3>
                        {details.standings.length === 0 && (<p>No players participated in this game.</p>)}
                        {details.standings.length > 0 && (
                            <table>
                                <thead>
                                    <tr>
                                        <th>Rank</th>
                                        <th>Player</th>
                                        <th>Points</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {details.standings.map(player => (
                                        <tr key={player.user_id}>
                                            <td>{player.daily_rank}</td>
                                            <td>{player.username}</td>
                                            <td>{player.total_points}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        )}
                    </div>
                )}

                <h3>My Result</h3>
                {!user.currentUser && (<p>Please log in to view your personal result.</p>)}
                {user.currentUser && game.my_total_points === null && (<p>You did not participate in this game.</p>)}
                {myLoading && <p>Loading your result...</p>}
                {myError !== "" && <p>{myError}</p>}
                {myResult !== null && (
                    <div>
                        <p>Daily Rank: {myResult.daily_rank}</p>
                        <p>Players Hit: {myResult.players_hit}</p>
                        <p>Hits Received: {myResult.hits_received}</p>
                        <p>Attack Points: {myResult.attack_points}</p>
                        <p>Damage Points: {myResult.damage_points}</p>
                        <p>Bonus Points: {myResult.bonus_points}</p>
                        <p>Pacifist Bonus: {myResult.pacifist_bonus ? " Yes" : " No"}</p>
                        <p><strong>Total Points: {myResult.total_points}</strong></p>
                    </div>
                )}

                {details !== null && (<GameReplay replayHexes={details.hexes} />)}
                <button onClick={onClose}>Close</button>
            </div>
        </Overlay>
    );
}