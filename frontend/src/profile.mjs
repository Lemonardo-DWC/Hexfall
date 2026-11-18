export function renderProfile() {
  // Temporary data until backend integration
  const user = {
    username: "Alice",
    level: 5,
    status: "Ready to play!",
    bio: "I enjoy playing Hexfall.",
    games: 12,
    wins: 4,
    points: 4200
  };

  document.getElementById("profile-username").textContent = user.username;
  document.getElementById("profile-level").textContent = "Level " + user.level;
  document.getElementById("profile-status").textContent = user.status;
  document.getElementById("profile-bio").textContent = user.bio;
  document.getElementById("profile-games").textContent = "Games Played: " + user.games;
  document.getElementById("profile-wins").textContent = "Wins: " + user.wins;
  document.getElementById("profile-points").textContent = "Total Points: " + user.points;
}
