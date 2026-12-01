// Result history page
import { useState, useEffect } from 'react';
import { getGameArchive } from '@/api/game.mjs';
import { useUser } from '@/context/UserContext.jsx';
import GameResults from '@/component/GameResults.jsx';

export default function ResultHistory() {
    const user = useUser();

    // Archived games
    const [games, setGames] = useState([]);

    // Pagination
    const [page, setPage] = useState(1);
    const [hasNext, setHasNext] = useState(false);

    // Request state
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // Selected game for the results overlay
    const [selectedGame, setSelectedGame] = useState(null);

    // Load archived games
    useEffect(() => {
        let ignore = false;

        setLoading(true);
        setError("");

        getGameArchive(
            page,
            (data) => {
                if (ignore === true){
                    return;
                }

                setGames(data.entries);
                setHasNext(data.has_next);
                setLoading(false);
            },
            (error) => {
                if (ignore === true){
                    return;
                }

                setError(error);
                setLoading(false);
            }
        );

        return () => {
            ignore = true;
        };

    }, [page, user.currentUser]);

    // Go to the previous page
    function previousPage() {
        if (page > 1){
            setPage(page - 1);
        }
    }

    // Go to the next page
    function nextPage() {
        if (hasNext === true){
            setPage(page + 1);
        }
    }

    // Display the winner's username
    function displayWinner(game) {
        if (game.winner === null){
            return "N/A";
        }

        return game.winner.username;
    }

    // Display the current user's points
    function displayPoints(game){
        if (game.my_total_points === null){
            return "N/A";
        }

        return game.my_total_points;
    }

    // Close the game results overlay
    function closeResults(){
        setSelectedGame(null);
    }

    return (
        <section id="history">
            <h2>Result History</h2>
            {loading && <p>Loading game history...</p>}
            {error !== "" && <p>{error}</p>}
            {loading === false && error === "" && games.length === 0 && (<p>No game results available yet.</p>)}

            {loading === false && error === "" && games.length > 0 && (
                <table>
                    <thead>
                        <tr>
                            <th>Date</th>
                            <th>Players</th>
                            <th>Winner</th>
                            <th>My Points</th>
                            <th>Details</th>
                        </tr>
                    </thead>

                    <tbody>
                        {games.map(game => (
                            <tr key={game.game_id}>
                                <td>{game.game_date}</td>
                                <td>{game.participant_count}</td>
                                <td>{displayWinner(game)}</td>
                                <td>{displayPoints(game)}</td>
                                <td><button onClick={() => setSelectedGame(game)}>View Results</button></td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}

            <div id="history-controls">
                <button disabled={page === 1 || loading === true} onClick={previousPage}>Previous</button>
                <span>Page {page}</span>
                <button disabled={hasNext === false || loading === true || error !== ""} onClick={nextPage}>Next</button>
            </div>

            {selectedGame !== null && (<GameResults game={selectedGame} onClose={closeResults}/>)}
        </section>
    );
}