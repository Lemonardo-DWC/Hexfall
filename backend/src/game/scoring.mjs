// game scoring rules
//
// pure function: takes one game's moves and modifier, returns each player's results;
// no database access, so it can be tested with made up data
//
// AI-assisted

const OCCUPY_POINTS = 1000;
const ATTACK_POINTS = 1000;        // scaled by percentage of participants a player hits
const DAMAGE_POINTS = 1000;        // scaled by percentage of participants a player gets hit by
const PACIFIST_BONUS = 750;
const PACIFIST_HIT_LIMIT = 0.05;   // pacifists hit by at most 5% of participants get the bonus

const hexKey = (q, r) => `${q},${r}`;

// all hexes within radius of (q, r), including itself
function hexesWithin(q, r, radius) {
	const hexes = [];
	for (let dq = -radius; dq <= radius; dq++) {
		for (let dr = -radius; dr <= radius; dr++) {
			if (Math.abs(dq + dr) > radius) continue;
			hexes.push(hexKey(q + dq, r + dr));
		}
	}
	return hexes;
}

// moves:    [{ user_id, occupy_q, occupy_r, attack_q, attack_r }]
// modifier: { key, params } or null
//
// returns:  [{ user_id, players_hit, hits_received, pacifist_bonus,
//              attack_points, damage_points, bonus_points, total_points, daily_rank }]
export function scoreGame(moves, modifier) {
	const participants = moves.length;
	if (participants === 0) return [];

	const params = modifier?.params ?? {};
	const splashRadius = modifier?.key === 'splash_attack' ? (params.radius ?? 1) : 0;

	// map out occupants on the board
	const occupants = new Map();
	for (const move of moves) {
		const key = hexKey(move.occupy_q, move.occupy_r);
		if (!occupants.has(key)) occupants.set(key, []);
		occupants.get(key).push(move.user_id);
	}

	// resolve every attack
	const playersHit = new Map();    // attacker -> number of players their attack hit
	const hitsReceived = new Map();  // player -> number of attacks that hit them

	// for each player move
	for (const move of moves) {

		// no attack; process next move
		if (move.attack_q === null) continue;

		// get players hit by attack (modified by splash radius)
		const hit = new Set();
		for (const key of hexesWithin(move.attack_q, move.attack_r, splashRadius)) {
			for (const userId of occupants.get(key) ?? []) {
				if (userId !== move.user_id) hit.add(userId); // don't count self
			}
		}

		// record number of players hit by attacker (attack's id is move.user_id)
		playersHit.set(move.user_id, hit.size);

		// increment hits received by 1 for players caught in the attack
		for (const userId of hit) {
			hitsReceived.set(userId, (hitsReceived.get(userId) ?? 0) + 1);
		}
	}

	// calculating results (points + miscellaneous data)
	const results = moves.map((move) => {
		const isAttacker = move.attack_q !== null;

		// hits landed/received
		const hits = playersHit.get(move.user_id) ?? 0;
		const received = hitsReceived.get(move.user_id) ?? 0;

		// hit by x percentage of participants
		const receivedRatio = received / participants;
			// division by zero is guarded at the top of the function with early return

		// damage received
		let damage = receivedRatio * DAMAGE_POINTS;
		if (modifier?.key === 'heavy_retaliation' && isAttacker && receivedRatio > params.hit_threshold) {
			damage *= params.damage_multiplier;
		}

		// pacifist bonuses
		const pacifistBonus = !isAttacker && receivedRatio <= PACIFIST_HIT_LIMIT;
		let bonus = pacifistBonus ? PACIFIST_BONUS : 0;
		if (pacifistBonus && modifier?.key === 'double_pacifist') {
			bonus *= params.bonus_multiplier;
		}

		// final point subtotals
		const attackPoints = Math.round((hits / participants) * ATTACK_POINTS);
		const damagePoints = Math.round(damage);
		const bonusPoints = Math.round(bonus);

		return {
			user_id:        move.user_id,
			players_hit:    hits,
			hits_received:  received,
			pacifist_bonus: pacifistBonus,
			attack_points:  attackPoints,
			damage_points:  damagePoints,
			bonus_points:   bonusPoints,
			total_points:   OCCUPY_POINTS + attackPoints + bonusPoints - damagePoints,
		};
	});

	// ranks: ties share a rank (1, 2, 2, 4)
	for (const result of results) {
		result.daily_rank = 1 + results.filter((other) => other.total_points > result.total_points).length;
	}

	return results;
}
