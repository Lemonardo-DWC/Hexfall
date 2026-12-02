// helper functions for discord stuff

// display names for modifier keys
const MODIFIER_NAMES = {
	double_pacifist: 'Double pacifist bonus',
	heavy_retaliation: 'Heavy retaliation',
	splash_attack: 'Splash attacks',
};

// gets the discord id of the user who invoked the interaction
export function getInvokerId(interaction) {
	return interaction.member?.user?.id ?? interaction.user?.id;
}

// helper to format rank entries into rows as strings
export function formatRankEntry({ rank, username, total_points }) {
	// truncate username to lengths of 16
	const name = username.length > 16
		? username.slice(0, 15) + '…'
		: username.padEnd(16);

	// #1    AnonUser            1,750
	return `#${rank}`.padEnd(4) + '  ' + name + '  ' + total_points.toLocaleString('en-US').padStart(7);
}

// formats a game's results into text display contents (for discord interaction callbacks)
export function formatResults(game, top) {
	const modifier = MODIFIER_NAMES[game.modifier_key] ?? 'None';
	const playerCount = game.participant_count;

	const summary = [
		`## Results for ${game.game_date}`,
		`Players: ${playerCount}`,
		`Modifier: ${modifier}`,
	].join('\n');

	// no players
	if (top.length === 0) {
		return [summary, 'Nobody played this game'];
	}

	const rows = top.map(formatRankEntry);
	return [summary, '```\n' + rows.join('\n') + '\n```'];
}
