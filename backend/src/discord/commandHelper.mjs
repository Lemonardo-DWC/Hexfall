import 'dotenv/config';
import axios from 'axios';

import formatTimeString from '#root/util/timeFormatter.mjs';

const discordAPI = 'https://discord.com/api/v10';

const commands = [];

// add provided command to a queue of commands to be registered
export function addCommand(command) {
	commands.push(command);
}

// sends a PUT request to register commands; the Discord app's commands will match the provided set
// of commands exactly (unmentioned commands are deleted, mentioned commands are upserted)
export async function registerCommands() {
	log('started registration');

	try {
		await axios.put(`${discordAPI}/applications/${process.env.DISCORD_CLIENT_ID}/commands`, commands, {
			headers: { "Authorization": `Bot ${process.env.DISCORD_BOT_TOKEN}` },
		});
		log(`registered commands: ${commands.map((c) => c.name).join(', ')}`);
	} catch (err) {
		log(`failed to register commands: ${JSON.stringify(err.response?.data ?? err.message)}`);
		process.exitCode = 1;
	}
}

function log(msg) {
	console.log(`[${formatTimeString(Date.now())}] - [DISCORD COMMANDS] - ${msg}`);
}
