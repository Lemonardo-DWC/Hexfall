// middleware functions for move submissions

import { body, validationResult } from 'express-validator';

import HexfallDb from '#root/db/db.mjs';
import { logError } from '#root/util/logger.mjs';

// IMPORTANT: must match hex_on_board() in internal/db/01_schema.sql
const BOARD_RADIUS = 10;

// check if axial coordinates (q, r) are on the board
function onBoard(q, r) {
	return Math.abs(q) <= BOARD_RADIUS
		&& Math.abs(r) <= BOARD_RADIUS
		&& Math.abs(q + r) <= BOARD_RADIUS;
}

// check if the client left out the given coordinate
function absent(coordinate) {
	return coordinate === undefined || coordinate === null;
}

// error handler for validators
function checkMoveError(req, res, next) {
	const errors = validationResult(req);
	if (!errors.isEmpty()) return res.status(400).json('bad request');

	next();
}

// check hex bounds and attack/occupy rules
function checkBoardBounds(req, res, next) {

	const { occupy_q, occupy_r, attack_q, attack_r } = req.body;

	// occupied hex must be on the board
	if (!onBoard(occupy_q, occupy_r)) return res.status(400).json('bad request');

	// pacifist submission; no attack at all
	if (absent(attack_q) && absent(attack_r)) return next();

	// attacks require both coordinates
	if (absent(attack_q) || absent(attack_r)) return res.status(400).json('bad request');

	// attacked hex must be on the board
	if (!onBoard(attack_q, attack_r)) return res.status(400).json('bad request');

	next();
}

// checks if session user is still allowed to submit/edit a move for today
export async function checkSubmission(req, res, next) {

	try {
		// now() comes from database so cutoff is judged by the same clock
		// as the trigger on moves
		const [game] = await HexfallDb`
			select id, status, now() < cutoff_at as before_cutoff
			from games
			where game_date = current_date
		`;

		// no game has been opened for today
		if (!game) return res.status(404).json('no game today');

		// game currently resolving, resolved, or past its cutoff
		if (game.status != 'open' || !game.before_cutoff) {
			return res.status(409).json('game is closed for moves');
		}

		// existing move by session user
		const [existing] = await HexfallDb`
			select 1
			from moves
			where game_id = ${game.id} and user_id = ${req.session.userId}
		`;

		// attach game and move data to request for later processing
		req.hexfall.game = game;
		req.hexfall.moveExists = Boolean(existing);

		next();

	} catch (err) {
		logError('failed to check move submission', err);
		return res.status(500).json('failed to check move submission');
	}
}

// occupied hex is required; attacked hex is optional (indicates pacifist move if omitted)
export const validateMove = [
	body('occupy_q').isInt({ min: -BOARD_RADIUS, max: BOARD_RADIUS }).toInt(),
	body('occupy_r').isInt({ min: -BOARD_RADIUS, max: BOARD_RADIUS }).toInt(),
	body('attack_q').optional({ values: 'null' }).isInt({ min: -BOARD_RADIUS, max: BOARD_RADIUS }).toInt(),
	body('attack_r').optional({ values: 'null' }).isInt({ min: -BOARD_RADIUS, max: BOARD_RADIUS }).toInt(),
	checkMoveError,
	checkBoardBounds,
];
