// game endpoints
//
// IMPORTANT: endpoints assume user inputs have already been
//            processed by middleware and are safe to use directly
//
// AI-assisted

import express from 'express';

import HexfallDb, { PG_CHECK_VIOLATION } from '#root/db/db.mjs';
import { logError } from '#root/util/logger.mjs';
import { toMove, toCurrentGame } from '#root/util/db.mjs';

import { requireSession } from '#root/middleware/auth/session.mjs';
import { checkSubmission, validateMove } from '#root/middleware/game/move.mjs';

const GameRouter = express.Router();

// user inputs: NONE
//
// get today's game and the session user's move of today (if it exists)
GameRouter.get('/today/', async (req, res) => {

	try {
		// today's game
		const [game] = await HexfallDb`
			select g.id, g.game_date::text as game_date, g.status, g.cutoff_at,
			       m.key as modifier_key, m.params as modifier_params
			from games g
			left join modifiers m on m.id = g.modifier_id
			where g.game_date = current_date
		`;

		// game not opened
		if (!game) return res.status(404).json('no game today');

		// check for user move
		let move = null;

		if (req.session?.userId) {
			const [submitted] = await HexfallDb`
				select occupy_q, occupy_r, attack_q, attack_r, submitted_at, updated_at
				from moves
				where game_id = ${game.id} and user_id = ${req.session.userId}
			`;

			move = submitted ?? null;
		}

		return res.json(toCurrentGame(game, move));

	} catch (err) {
		logError('failed to fetch todays game', err);
		return res.status(500).json('failed to fetch todays game');
	}
});

// user inputs: occupy_q, occupy_r, attack_q, attack_r
//
// submits today's move, replacing a previous one entirely if it exists
// no attack means a pacifist move and clears a previous attack
GameRouter.put('/today/move/', requireSession, validateMove, checkSubmission, async (req, res) => {

	const { occupy_q, occupy_r, attack_q, attack_r } = req.body;

	try {
		const [move] = await HexfallDb`
			insert into moves (game_id, user_id, occupy_q, occupy_r, attack_q, attack_r)
			values (
				${req.hexfall.game.id},
				${req.session.userId},
				${occupy_q},
				${occupy_r},
				${attack_q ?? null},
				${attack_r ?? null}
			)
			on conflict (game_id, user_id) do update set
				occupy_q = excluded.occupy_q,
				occupy_r = excluded.occupy_r,
				attack_q = excluded.attack_q,
				attack_r = excluded.attack_r
			returning occupy_q, occupy_r, attack_q, attack_r, submitted_at, updated_at
		`;

		return res.status(req.hexfall.moveExists ? 200 : 201).json(toMove(move));

	} catch (err) {
		// cutoff time passed between the middleware check and this write
		if (err.code == PG_CHECK_VIOLATION) return res.status(409).json('game is closed for moves');

		logError('failed to submit move', err);
		return res.status(500).json('failed to submit move');
	}
});

export default GameRouter;
