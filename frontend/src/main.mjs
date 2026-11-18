import { renderHexMap } from './hexmap.mjs';
import { renderLeaderboard } from './leaderboard.mjs';
import { renderProfile } from './profile.mjs';
import { initAuth } from './auth.mjs';

renderHexMap();
renderLeaderboard();
renderProfile();
initAuth();

const menuButton = document.getElementById("menu-button");
const menu = document.getElementById("menu");

const gamePage = document.getElementById("game");
const leaderboardPage = document.getElementById("leaderboard");
const profilePage = document.getElementById("profile");

menuButton.addEventListener("click", function () {
  menu.hidden = !menu.hidden;
});

document.getElementById("game-link").addEventListener("click", function () {
  gamePage.hidden = false;
  leaderboardPage.hidden = true;
  profilePage.hidden = true;
  menu.hidden = true;
});

document.getElementById("leaderboard-link").addEventListener("click", function () {
  gamePage.hidden = true;
  leaderboardPage.hidden = false;
  profilePage.hidden = true;
  menu.hidden = true;
});

document.getElementById("profile-link").addEventListener("click", function () {
  gamePage.hidden = true;
  leaderboardPage.hidden = true;
  profilePage.hidden = false;
  menu.hidden = true;
});

// TODO: Replace this placeholder when Result History is implemented.
document.getElementById("history-link").addEventListener("click", function () {
  alert("Result History is not available yet.");
  menu.hidden = true;
});
