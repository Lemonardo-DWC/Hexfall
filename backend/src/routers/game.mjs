// game endpoints
//
// IMPORTANT: endpoints assume user inputs have already been
//            processed by middleware and are safe to use directly
//
// AI-assisted

import express from 'express';

import HexfallDb, { PG_CHECK_VIOLATION } from '#root/db/db.mjs';
import { logError } from '#root/util/logger.mjs';
import { toMove, toCurrentGame, toArchiveEntry, toResolvedGame, toMyResult } from '#root/util/db.mjs';

import { requireSession } from '#root/middleware/auth/session.mjs';
import { moveLimiter } from '#root/middleware/rateLimit.mjs';
import { checkSubmission, validateMove } from '#root/middleware/game/move.mjs';
import { validateGameId, validatePage } from '#root/middleware/game/params.mjs';

const GameRouter = express.Router();

// archived games per page
const PAGE_SIZE = 20;

// standings returned with a game's details
const STANDINGS_LIMIT = 50;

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
GameRouter.put('/today/move/', requireSession, moveLimiter, validateMove, checkSubmission, async (req, res) => {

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

// resolved game endpoints /////////////////////////////////
//
// IMPORTANT: '/archive/' must stay above '/:gameId/', so 'archive'
//            doesn't get matched as a game id
//
// user inputs: page
//
// public read; a page of resolved games, newest first
GameRouter.get('/archive/', validatePage, async (req, res) => {

	const { page = 1} = req.query;

	try {
		// the winner is picked with a lateral join since daily_rank 1 can be shared;
		// my_total_points stays null without a session, as the join matches nothing
		//
		// one row past the page says whether another page follows
		const games = await HexfallDb`
			select g.id as game_id, g.game_date::text as game_date,
			       g.participant_count, g.resolved_at,
			       m.key as modifier_key, m.params as modifier_params,
			       w.user_id as winner_id, w.username as winner_username,
			       w.total_points as winner_points,
			       mine.total_points as my_total_points
			from games g
			left join modifiers m on m.id = g.modifier_id
			left join lateral (
				select d.user_id, u.username, d.total_points
				from daily_results d
				join users u on u.id = d.user_id
				where d.game_id = g.id and d.daily_rank = 1
				order by u.username
				limit 1
			) w on true
			left join daily_results mine
				on mine.game_id = g.id and mine.user_id = ${req.session?.userId ?? null}::uuid
			where g.status = 'resolved'
			order by g.game_date desc
			limit ${PAGE_SIZE + 1} offset ${(page - 1) * PAGE_SIZE}
		`;

		const hasNext = games.length > PAGE_SIZE;
		const entries = hasNext ? games.slice(0, PAGE_SIZE) : games;

		return res.json({
			page:      page,
			page_size: PAGE_SIZE,
			has_next:  hasNext,
			entries:   entries.map(toArchiveEntry),
		});

	} catch (err) {
		logError('failed to fetch game archive', err);
		return res.status(500).json('failed to fetch game archive');
	}
});

// user inputs: gameId
//
// public read; one game's details, with the replay summary and the day's standings
GameRouter.get('/:gameId/', validateGameId, async (req, res) => {

	try {
		const [game] = await HexfallDb`
			select g.id as game_id, g.game_date::text as game_date, g.status,
			       g.participant_count, g.resolved_at, g.replay,
			       m.key as modifier_key, m.params as modifier_params
			from games g
			left join modifiers m on m.id = g.modifier_id
			where g.id = ${req.params.gameId}
		`;

		if (!game) return res.status(404).json('game not found');

		// empty until the game resolves
		const standings = await HexfallDb`
			select d.user_id, u.username, d.total_points, d.daily_rank
			from daily_results d
			join users u on u.id = d.user_id
			where d.game_id = ${req.params.gameId}
			order by d.daily_rank, u.username
			limit ${STANDINGS_LIMIT}
		`;

		return res.json(toResolvedGame(game, standings));

	} catch (err) {
		logError('failed to fetch game', err);
		return res.status(500).json('failed to fetch game');
	}
});

// user inputs: gameId
//
// the session user's own result for one game
GameRouter.get('/:gameId/myresult/', requireSession, validateGameId, async (req, res) => {

	try {
		const [result] = await HexfallDb`
			select players_hit, hits_received, pacifist_bonus, attack_points,
			       damage_points, bonus_points, total_points, daily_rank
			from daily_results
			where game_id = ${req.params.gameId} and user_id = ${req.session.userId}
		`;

		// the user did not play that game, or it has not resolved yet
		if (!result) return res.status(404).json('result not found');

		return res.json(toMyResult(result));

	} catch (err) {
		logError('failed to fetch game result', err);
		return res.status(500).json('failed to fetch game result');
	}
});

export default GameRouter;
