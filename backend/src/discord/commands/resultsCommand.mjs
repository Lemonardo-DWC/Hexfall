// discord slash command
//
// view results of the latest resolved game
//
// AI-assisted: postgresql queries

import { InteractionResponseType as IRT } from 'discord-interactions';

import HexfallDb from '#root/db/db.mjs';
import { getInvokerId, formatResults } from '#root/util/discord.mjs';

// displays results of the latest resolved game;
// additionally displays the stats of the invoking user
async function resultsCommand(res, interaction) {

	const invokerId = getInvokerId(interaction);

	// latest resolved game
	const [game] = await HexfallDb`
		select g.id, g.game_date::text as game_date, g.participant_count, m.key as modifier_key
		from games g
		left join modifiers m on m.id = g.modifier_id
		where g.status = 'resolved'
		order by g.game_date desc
		limit 1
	`;

	// no resolved games
	if (!game) {
		return res.send({
			type: IRT.CHANNEL_MESSAGE_WITH_SOURCE,
			data: { content: 'No games have been resolved yet, check again later' },
		});
	}

	// top players of that game, and the invoking user's result
	const [top, [invoker]] = await Promise.all([

		// top 50 players
		HexfallDb`
			select u.username, d.daily_rank as rank, d.total_points
			from daily_results d
			join users u on u.id = d.user_id
			where d.game_id = ${game.id}
			order by d.daily_rank, u.username
			limit 50
		`,

		// invoking user
		HexfallDb`
			select d.game_id, d.daily_rank as rank, d.total_points, d.players_hit, d.hits_received, d.pacifist_bonus
			from users u
			left join daily_results d on d.user_id = u.id and d.game_id = ${game.id}
			where u.discord_id = ${invokerId}
		`,
	]);

	// interaction response components
	const components = formatResults(game, top).map((content) => ({ type: 10, content }));

	// attach invoking user's result
	if (invoker) {
		components.push({ type: 10, content: formatInvokerResults(invoker) });
	}

	// send interaction response
	return res.send({
		type: IRT.CHANNEL_MESSAGE_WITH_SOURCE,
		data: {
			flags: 1 << 15, // IS_COMPONENTS_V2
			components,
		},
	});
}

// formatter for invoking user's results
function formatInvokerResults(invoker) {
	if (invoker.game_id == null) {
		return "You didn't play this game";
	}

	const invokerResults = [
		`### Your Result${invoker.pacifist_bonus ? ' (Pacifist)' : ''}`,
		`Rank: ${invoker.rank}`,
		`Points: ${invoker.total_points.toLocaleString('en-US')}`,
		`Players hit: ${invoker.players_hit}`,
		`Hit by: ${invoker.hits_received}`,
	];

	return invokerResults.join('\n');
}

export default resultsCommand;
