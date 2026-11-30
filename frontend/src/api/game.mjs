// Game API requests

// Get today's game
export async function getTodayGame(){
    const response = await fetch("/api/game/today/");

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error);
    }

    return await response.json();
}

// submit or update a move
export async function submitGameMove(move) {
    const response = await fetch("/api/game/today/move/", {
        method: "PUT",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify(move)
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error);
    }

    return await response.json();
}
