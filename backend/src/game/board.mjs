// board definition
//
// IMPORTANT: must match hex_on_board() in internal/db/01_schema.sql

export const BOARD_RADIUS = 10;

// check if axial coordinates (q, r) are on the board
export function onBoard(q, r) {
	return Math.abs(q) <= BOARD_RADIUS
		&& Math.abs(r) <= BOARD_RADIUS
		&& Math.abs(q + r) <= BOARD_RADIUS;
}
