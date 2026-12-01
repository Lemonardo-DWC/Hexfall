import { makeFetchRequest } from "./request.mjs";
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

// Get archived games
export function getGameArchive(page, onSuccess, onFail) {
    return makeFetchRequest(
        () => fetch("/api/game/archive/?page=" + page), onSuccess, onFail
    );
}

// Get the details of a game
export function getGameDetails(gameId, onSuccess, onFail) {
    return makeFetchRequest(
        () => fetch("/api/game/" + gameId + "/"), onSuccess, onFail
    );
}

// Get the current user's result for a game
export function getMyGameResult(gameId, onSuccess, onFail) {
    return makeFetchRequest(
        () => fetch("/api/game/" + gameId + "/myresult/"), onSuccess, onFail
    );
}