// Display the results of a resolved game
import { useState, useEffect } from 'react';
import Overlay from '@/util/Overlay.jsx';
import { getGameDetails, getMyGameResult } from '@/api/game.mjs';
import { useUser } from '@/context/UserContext.jsx';
import GameReplay from '@/component/GameReplay.jsx';
import '@/styles/replay.css';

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

    // Highlight the top three players
    function getRankClass(rank) {
        if (rank === 1) {
            return "result-gold";
        }

        if (rank === 2) {
            return "result-silver";
        }

        if (rank === 3) {
            return "result-bronze";
        }

        return "";
    }
  
    return (
        <Overlay onClose={onClose} extraClasses="game-results-overlay">
            <div className="card game-results-card">

                {/* Results header */}
                <div className="results-header">
                    <h2>Game Results</h2>
                    <button className="results-close-button" onClick={onClose} aria-label="Close game results">×</button>
                </div>

		    {/* Game replay */}
                {details !== null && (<GameReplay replayHexes={details.hexes} />)}

                <p className="results-date">{game.game_date}</p>
                {loading && <p>Loading game results...</p>}
                {error !== "" && <p>{error}</p>}

                {/* Daily standings */}
                {details !== null && (
                    <section className="results-section">
                        <p className="results-description">Participants: {details.participant_count}</p>
                        <h3>Daily Standings</h3>

                        {details.standings.length === 0 && (<p>No players participated in this game.</p>)}

                        {details.standings.length > 0 && (
                            <div className="results-table-container">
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
                                                <td className={getRankClass(player.daily_rank)}>
                                                    {player.daily_rank}
                                                </td>
                                                <td>{player.username}</td>
                                                <td>{player.total_points}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </section>
                )}

                {/* Personal game result */}
                <section className="results-section">
                    <h3>My Result</h3>

                    {!user.currentUser && (<p>Please log in to view your personal result.</p>)}
                    {user.currentUser && game.my_total_points === null && (<p>You did not participate in this game.</p>)}
                    {myLoading && <p>Loading your result...</p>}
                    {myError !== "" && <p>{myError}</p>}
                    {myResult !== null && (
                    <div>
                        <div id="result-total">
                            <p>Total Points</p>
                            <strong>{myResult.total_points}</strong>
                        </div>

                        <div id="personal-result-stats">

                            <div className="result-stat">
                                <p>Daily Rank</p>
                                <strong>{myResult.daily_rank}</strong>
                            </div>

                            <div className="result-stat">
                                <p>Players Hit</p>
                                <strong>{myResult.players_hit}</strong>
                            </div>

                            <div className="result-stat">
                                <p>Hits Received</p>
                                <strong>{myResult.hits_received}</strong>
                            </div>

                            <div className="result-stat">
                                <p>Attack Points</p>
                                <strong>{myResult.attack_points}</strong>
                            </div>

                            <div className="result-stat">
                                <p>Damage Points</p>
                                <strong>{myResult.damage_points}</strong>
                            </div>

                            <div className="result-stat">
                                <p>Bonus Points</p>
                                <strong>{myResult.bonus_points}</strong>
                            </div>

                        </div>

                        <p className="results-description">
                            Pacifist Bonus: {myResult.pacifist_bonus ? "Yes" : "No"}
                        </p>
                    </div>)}
                </section>

                <button onClick={onClose}>Close</button>
            </div>
        </Overlay>
    );

}
