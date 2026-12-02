// discord slash command
//
// view leaderboard
//
// AI-assisted: postgresql queries

import { InteractionResponseType as IRT } from 'discord-interactions';

import HexfallDb from '#root/db/db.mjs';
import { getInvokerId, formatRankEntry } from '#root/util/discord.mjs';

const CURRENT_WEEK = HexfallDb`date_trunc('week', current_date::timestamp)::date`;

// displays the top 50 standings of the current week's leaderboard;
// additionally displays the invoking user's performance in the current week
// if they have participated in any resolved weeks
async function leaderboardCommand(res, interaction) {

	const discordId = getInvokerId(interaction);

	// leaderboard standings, with standing of the invoking user
	const [standings, [invoker]] = await Promise.all([
		
		// top 50 standings
		HexfallDb`
			select username, total_points, rank::int as rank
			from weekly_leaderboard
			where week_start = ${CURRENT_WEEK}
			order by rank, username
			limit 50
		`,

		// invoking user
		HexfallDb`
			select u.id as user_id, l.rank::int as rank, l.total_points
			from users u
			left join weekly_leaderboard as l on l.user_id = u.id and l.week_start = ${CURRENT_WEEK}
			where u.discord_id = ${discordId}
		`,
	]);

	// nothing resolved yet for this week
	if (standings.length == 0 ) {
		return res.send({
			type: IRT.CHANNEL_MESSAGE_WITH_SOURCE,
			data: { content: 'No results yet for this week, check again later' },
		});
	}

	// format entries into array of strings representing each row
	const rows = standings.map((s) => formatRankEntry(s));

	// interaction response components
	const components = [
		{ type: 10, content: "## This week's top 50 standings:" },
		{ type: 10, content: '```\n' + rows.join('\n') + '\n```' },
	];

	// attach invoking user ranking to components
	if (invoker) {
		components.push({
			type: 10,
			content: invoker.rank
				? `Your standing: #${invoker.rank} -- ${invoker.total_points.toLocaleString('en-US')} pts`
				: "You haven't participated in any resolved games this week yet",
		});
	}

	// send interaction response
	return res.send({
		type: IRT.CHANNEL_MESSAGE_WITH_SOURCE,
		data: {
			flags: 1 << 15,      // IS_COMPONENTS_V2
			components,
		}
	});
}

export default leaderboardCommand;
