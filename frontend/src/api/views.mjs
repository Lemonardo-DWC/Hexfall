// Leaderboard and player statistics API requests
// Get a page of the weekly leaderboard
export async function getLeaderboard(page) {
    const response = await fetch(`/api/views/leaderboard/?page=${page}`);

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error);
    }

    return await response.json();
}

// get the statistics of a player
export async function getUserStats(userId) {
    const response = await fetch(`/api/views/stats/${userId}/`);

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error);
    }

    return await response.json();
}