import express from 'express';
import {
	InteractionType,
	verifyKeyMiddleware,
} from 'discord-interactions';

import commandDispatcher from '#root/discord/commandDispatcher.mjs';

const DiscordRouter = express.Router();

// discord interactions endpoint
// NOTE: verifyKeyMiddleware already answers PING requests
DiscordRouter.post('/interactions/', verifyKeyMiddleware(process.env.DISCORD_PUBLIC_KEY), (req, res) => {
	const { type } = req.body;
	const interaction = req.body;

	if (type === InteractionType.APPLICATION_COMMAND) {
		return commandDispatcher(res, interaction);
	}

	return res.status(400).json({ error: 'unsupported interaction type' });
});

export default DiscordRouter;
