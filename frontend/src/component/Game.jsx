
// Game page
import { useState, useEffect } from 'react';
import HexMap from '@/component/HexMap.jsx';
import { getTodayGame, submitGameMove } from '@/api/game.mjs';
import { useUser } from '@/context/UserContext.jsx';
import '@/styles/hexmap.css';
import { useNotifier } from '@/context/NotifierContext.jsx';

// Get the display name of the modifier
function getModifierName(modifier) {
    if (modifier === null){
        return "No modifier today";
    }

    if (modifier.key === "heavy_retaliation"){
        return "Heavy Retaliation";
    }
    else if (modifier.key === "splash_attack"){
        return "Splash Attack";
    }
    else if (modifier.key === "double_pacifist"){
        return "Double Pacifist";
    }
    else{
        return modifier.key;
    }
}

// get description of the modifier
function getModifierDescription(modifier) {
    if (modifier === null){
        return "Normal game rules apply.";
    }

    const params = modifier.params;

    if (modifier.key === "heavy_retaliation"){
        return `Attackers hit by more than ${params.hit_threshold * 100}% of participants receive ${params.damage_multiplier}x damage.`;
    }
    else if(modifier.key === "splash_attack"){
        return `Attacks hit all hexes within ${params.radius} hexes of the target.`;
    }
    else if(modifier.key === "double_pacifist"){
        return `Eligible pacifists receive ${params.bonus_multiplier}x the normal pacifist bonus.`;
    }
    else {
        return "No description available.";
    }
}

export default function Game() {
    // Current user
    const user = useUser();
    const currentUser = user.currentUser;

    // Player's current selections
    const [occupyHex, setOccupyHex] = useState(null);
    const [attackHex, setAttackHex] = useState(null);
    const [step, setStep] = useState("occupy");

    // Submission state
    const [submitted, setSubmitted] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [message, setMessage] = useState("");

    // Today's game information
    const [game, setGame] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [timeRemaining, setTimeRemaining] = useState("");

    // Notification system
    const notifier = useNotifier();

    // Check whether the player can play
    let canPlay = false;

    if (currentUser !== null && game !== null && game.status === "open" &&
        new Date(game.cutoff_at) > new Date() && loading === false && submitting === false && error === "") {
        canPlay = true;
    }

    function formatTime(number) {
        if (number < 10) {
            return "0" + number;
        }

        return String(number);
    }

    // Load today's game and restore the saved move
    useEffect(() => {
        let ignore = false;

        async function loadGame() {
            setLoading(true);
            setError("");
            setMessage("");
            setGame(null);

            // Reset previous selections
            setOccupyHex(null);
            setAttackHex(null);
            setSubmitted(false);
            setStep("occupy");

            try {
                const data = await getTodayGame();

                if (ignore === true){
                    return;
                }

                setGame(data);
                setSubmitted(data.submitted);

                // Restore the saved move
                if (data.move !== null) {
                    setOccupyHex({q: data.move.occupy_q, r: data.move.occupy_r});

                    if (data.move.attack_q !== null && data.move.attack_r !== null){
                        setAttackHex({q: data.move.attack_q, r: data.move.attack_r});
                    }

                    setStep("attack");
                }
            } catch (err) {
                if (ignore === false){
                    setError(err.message);
                }

            } finally{
                if (ignore === false) {
                    setLoading(false);
                }
            }
        }

        loadGame();

        return () => {
            ignore = true;
        };

    }, [currentUser]);


    // Update the countdown every second
    useEffect(() => {
        if (game === null) {
            return;
        }

        function updateCountdown() {
            const cutoff = new Date(game.cutoff_at).getTime();
            const now = Date.now();
            const remaining = cutoff - now;

            if (remaining <= 0) {
                setTimeRemaining("00:00:00");
                return;
            }

            const totalSeconds = Math.floor(remaining / 1000);

            const hours = Math.floor(totalSeconds / 3600);
            const minutes = Math.floor((totalSeconds % 3600) / 60);
            const seconds = totalSeconds % 60;

            setTimeRemaining(
                formatTime(hours) + ":" +
                formatTime(minutes) + ":" +
                formatTime(seconds)
            );
        }

        updateCountdown();

        const timer = setInterval(updateCountdown, 1000);

        return () => {
            clearInterval(timer);
        };
    }, [game]);

    // Handle hex selection
    function handleHexClick(q, r) {
        if (canPlay === false){
            return;
        }

        setMessage("");

        if (step === "occupy") {
            setOccupyHex({ q: q, r: r });
            setAttackHex(null);
            setStep("attack");
        } else{
            // Do not attack the occupied hex
            if (q === occupyHex.q && r === occupyHex.r){
                return;
            }

            setAttackHex({ q: q, r: r });
        }
    }

    // Change the occupied hex
    function changeOccupy() {
        if (canPlay === false){
            return;
        }

        setOccupyHex(null);
        setAttackHex(null);
        setStep("occupy");
        setMessage("");
    }

    // Skip attacking
    function skipAttack() {
        if (canPlay === false){
            return;
        }

        setAttackHex(null);
        setMessage("You chose not to attack.");
    }

    // Submit or update today's move
    async function submitMove() {
        if (canPlay === false || occupyHex === null) {
            return;
        }

        // Check the cutoff again before submitting
        if (new Date(game.cutoff_at) <= new Date()) {
            notifier.notifyError("Today's game is closed.");
            return;
        }

        // Create the move object
        const move = {occupy_q: occupyHex.q, occupy_r: occupyHex.r};

        // Attack is optional
        if (attackHex !== null) {
            move.attack_q = attackHex.q;
            move.attack_r = attackHex.r;
        }

        setSubmitting(true);
        setMessage("");

        try {
            await submitGameMove(move);
            setSubmitted(true);
            notifier.notifyMessage("Move saved successfully!");
        } catch (err) {
            notifier.notifyError(err.message);
        } finally {
            setSubmitting(false);
        }
    }
    // Game instructions
    let instruction;

    if (loading === true) {
        instruction = "Loading today's game...";
    }
    else if (error !== "") {
        instruction = error;
    }
    else if (currentUser === null) {
        instruction = "Please log in to play.";
    } 
    else if (game === null || game.status !== "open" || new Date(game.cutoff_at) <= new Date()){
        instruction = "Today's game is closed.";
    }
    else if (submitting === true){
        instruction = "Submitting move...";
    }
    else if (step === "occupy") {
        instruction = "Select a hex to occupy.";
    }
    else {
        instruction = "Select a hex to attack, or skip attacking.";
    }

    // Submit button text
    let submitButtonText = "Submit";

    if (submitted === true) {
        submitButtonText = "Update Move";
    }

    return (
        <section id="game">
            <aside>
                <section>
                    <h2>Game Rules</h2>
                        <p>Occupy a hex: +1000 points.</p>
                        <p>Attack points: percentage of players hit x 1000.</p>
                        <p>Damage: percentage of players hitting you x 1000.</p>
                        <p>Pacifist bonus: +750 points if you do not attack and are hit by at most 5% of participants.</p>
                        <p>You can update your move before the cutoff.</p>
                </section>

                <section id="modifier">
                    <h2>Today's Modifier</h2>
                    {loading && <p>Loading...</p>}
                    {error !== "" && <p>{error}</p>}
                    {game !== null && (
                        <div>
                        <h3>{getModifierName(game.modifier)}:</h3>
                        <p>{getModifierDescription(game.modifier)}</p>
                        </div>
                    )}
                </section>
            </aside>

            <div id="game-content">
                {/* Today's game information */}
                {game !== null && (
                    <div id="game-info">
                        <p>Game Date: {game.game_date}</p>
                        <p>Status: {game.status}</p>
                        <p>
                            Cutoff: {new Date(game.cutoff_at).toLocaleString()}
                        </p>
                    </div>
                )}

                {game !== null && game.status === "open" && (
                    <div id="countdown">
                        <p id="countdown-label">TIME REMAINING</p>
                        <h2 id="countdown-time">{timeRemaining}</h2>
                        <p id="countdown-description">Submit your move before the round ends.</p>
                    </div>
                )}

                <h2 id="instruction">{instruction}</h2>

                <HexMap occupyHex={occupyHex} attackHex={attackHex} handleHexClick={handleHexClick}/>

                {/* Map legend */}
                <div id="map-legend">
                    <div className="legend-item">
                        <span id="occupy-color"></span>
                        <span>Occupy</span>
                    </div>

                    <div className="legend-item">
                        <span id="attack-color"></span>
                        <span>Attack</span>
                    </div>
                </div>

                <div id="controls">
                    <button id="change-occupy" disabled={canPlay === false || occupyHex === null} onClick={changeOccupy}>
                        Change Occupy
                    </button>

                    <button id="skip-attack" disabled={canPlay === false || step !== "attack"} onClick={skipAttack}>
                        Skip Attack
                    </button>

                    <button id="submit-move" disabled={canPlay === false || occupyHex === null} onClick={submitMove}>
                        {submitButtonText}
                    </button>
                </div>

                <p id="message">{message}</p>
            </div>
        </section>
    );
}
