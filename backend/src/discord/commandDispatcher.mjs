import { InteractionResponseType as IRT } from 'discord-interactions';

import { logError } from '#root/util/logger.mjs';

import leaderboardCommand from '#root/discord/commands/leaderboardCommand.mjs';
import statCommand from '#root/discord/commands/statCommand.mjs';
import resultsCommand from '#root/discord/commands/resultsCommand.mjs';

// dispatches the appropriate command handler based on provided
// data from interaction
async function commandDispatcher(res, interaction) {
	const { name } = interaction.data;

	try {
		switch (name) {
		case 'leaderboard':
			return await leaderboardCommand(res, interaction);
		case 'stats':
			return await statCommand(res, interaction);
		case 'results':
			return await resultsCommand(res, interaction);
		default:
			return res.send({
				type: IRT.CHANNEL_MESSAGE_WITH_SOURCE,
				data: {
					content: 'Unknown Command',
					flags: 1 << 6, // EPHEMERAL - only visible to invoker
				}
			});
		}
	} catch (err) {
		logError(`discord command ${name} failed`, err);
		return res.send({
			type: IRT.CHANNEL_MESSAGE_WITH_SOURCE,
			data: {
				content: 'Something went wrong, please try again later',
				flags: 1 << 6, // EPHEMERAL - only visible to invoker
			},
		});
	}
}

export default commandDispatcher;
