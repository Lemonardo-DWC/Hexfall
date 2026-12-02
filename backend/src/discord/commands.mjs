import {
	addCommand,
	registerCommands,
} from '#root/discord/commandHelper.mjs';

// views latest leaderboard
addCommand({
	name: 'leaderboard',
	description: "This week's leaderboard",
	type: 1,
});

// views user stats (uses the calling user if no argument is provided)
addCommand({
	name: 'stats',
	description: "A player's profile and stats (yours if no user is given)",
	type: 1,
	options: [
		{ name: 'user', description: 'Player to look up', type: 6, required: false },
	],
});

// views latest stats
addCommand({
	name: 'results',
	description: 'Results of the latest resolved game',
	type: 1,
});

await registerCommands();
