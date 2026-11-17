export function renderLeaderboard() {

    // TODO: Replace these sample players with data from the backend weekly leaderboard API.
    // TODO: Confirm whether the API returns sorted rankings.
    const players = [
        { username: "Alice", points: 4200 },
        { username: "Bob", points: 3500 },
        { username: "Charlie", points: 2800 }
    ];

    const tbody = document.getElementById("leaderboard-body");
    tbody.replaceChildren();

    for (let i = 0; i < players.length; i++) {
        const row = document.createElement("tr");

        const rank = document.createElement("td");
        rank.textContent = i + 1;

        const username = document.createElement("td");
        username.textContent = players[i].username;

        const points = document.createElement("td");
        points.textContent = players[i].points;

        row.appendChild(rank);
        row.appendChild(username);
        row.appendChild(points);

        tbody.appendChild(row);
    }
}
