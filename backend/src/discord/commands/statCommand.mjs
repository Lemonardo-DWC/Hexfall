// discord slash command
//
// view stats of a user
//
// AI-assisted: postgresql queries

import { InteractionResponseType as IRT } from 'discord-interactions';

import HexfallDb from '#root/db/db.mjs';
import { getInvokerId } from '#root/util/discord.mjs';

// displays stats of a target user; if no target user was provided,
// the stats of the invoking user is displayed
async function statCommand(res, interaction) {

	const targetUserId = getTargetUserId(interaction);

	const [stats] = await HexfallDb`
		select u.username, u.status,
		       s.career_attacks_landed::int   as career_attacks_landed,
		       s.career_attacks_received::int as career_attacks_received,
		       s.career_games_played::int     as career_games_played,
		       s.top_1_finishes::int          as top_1_finishes,
		       s.top_50_finishes::int         as top_50_finishes,
		       s.top_150_finishes::int        as top_150_finishes,
		       s.top_500_finishes::int        as top_500_finishes,
		       s.average_weekly_score, s.highest_weekly_score, s.lowest_weekly_score,
		       p.percentile,
		       l.rank::int as week_rank, l.total_points as week_points
		from users u
		join user_stats s on s.user_id = u.id
		left join user_percentile p on p.user_id = u.id
		left join weekly_leaderboard l on l.user_id = u.id
		     and l.week_start = date_trunc('week', current_date::timestamp)::date
		where u.discord_id = ${targetUserId}
	`;

	// no hexfall account with matching discord id
	if (!stats) {
		return res.send({
			type: IRT.CHANNEL_MESSAGE_WITH_SOURCE,
			data: {
				flags: 1 << 6, // EPHEMERAL - only visible to invoker
				content: targetUserId === getInvokerId(interaction)
					? 'Your Discord account is not bound to a Hexfall account yet'
					: `<@${targetUserId}> does not have a Hexfall account`,
			}
		});
	}

	// send interaction response
	return res.send({
		type: IRT.CHANNEL_MESSAGE_WITH_SOURCE,
		data: {
			flags: 1 << 15, // IS_COMPONENTS_V2
			allowed_mentions: { parse: [] },
			components: [{ type: 10, content: formatStats(stats) }],
		},
	});
}

// gets the discord id of the target user; if no target user, gets the invoker's instead
function getTargetUserId(interaction) {
	return interaction.data.options?.find((o) => o.name === 'user')?.value
		?? getInvokerId(interaction);
}

// forms stats into nice md representation
function formatStats(stats) {

	const {
		username, status,

		career_attacks_landed, career_attacks_received, career_games_played,

		top_1_finishes, top_50_finishes, top_150_finishes, top_500_finishes,

		average_weekly_score, highest_weekly_score, lowest_weekly_score,

		percentile,

		week_rank, week_points
	} = stats;

	const topPercentagePlayer = percentile == null
		? null 
		: Math.max(1, Math.round((1-percentile)*100));

	const msg = [
		`## ${username}'s Profile` + (topPercentagePlayer ? ` - Top ${topPercentagePlayer}% Player` : ''),
		status && `*${status}*`,
		`### Career Summary`,
		`Total games played:   ${career_games_played}`,
		`Total attacks landed: ${career_attacks_landed}`,
		`Total hits received:  ${career_attacks_received}`,
		`Times finished as first:    ${top_1_finishes   ?? 0}`,
		`Times finished as top 50:   ${top_50_finishes  ?? 0}`,
		`Times finished as top 150:  ${top_150_finishes ?? 0}`,
		`Times finished as top 500:  ${top_500_finishes ?? 0}`,
		`Average weekly score: ${average_weekly_score ?? '--'}`,
		`Highest weekly score: ${highest_weekly_score ?? '--'}`,
		`Lowest weekly score:  ${lowest_weekly_score  ?? '--'}`,
		`### This week's performance:`,
		`Rank:   ${week_rank   ?? '--'}`,
		`Points: ${week_points ?? '--'}`,
	].filter(Boolean).join('\n');

	return msg;
}

export default statCommand;
