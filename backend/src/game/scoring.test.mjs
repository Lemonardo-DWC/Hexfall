// unit tests for the scoring rules
//
// AI-assisted

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { scoreGame } from '#root/game/scoring.mjs';

// same params as internal/db/03_seed_modifiers.sql
const DOUBLE_PACIFIST   = { key: 'double_pacifist', params: { bonus_multiplier: 2 } };
const HEAVY_RETALIATION = { key: 'heavy_retaliation', params: { hit_threshold: 0.30, damage_multiplier: 1.5 } };
const SPLASH_ATTACK     = { key: 'splash_attack', params: { radius: 1 } };

// a move: occupy (oq, or), optional attack (aq, ar)
function move(user_id, oq, or, aq = null, ar = null) {
	return { user_id, occupy_q: oq, occupy_r: or, attack_q: aq, attack_r: ar };
}

// results as { user_id: result, ... }
function byUser(results) {
	return Object.fromEntries(results.map((r) => [r.user_id, r]));
}

// n (up to 18) pacifists on rows r = {5, 6}, q = [-9, -1]
// pacifists are at least 4 hexes away from the hexes the tests attack around (0, 0)
function bystanders(n, firstId = 100) {
	return Array.from({ length: n }, (_, i) => move(firstId + i, (i % 9) - 9, i < 9 ? 5 : 6));
}

test('no moves gives no results', () => {
	assert.deepEqual(scoreGame([], null), []);
});

// no modifiers ////////////////////////////////////////////////////////////////

test('a lone pacifist gets occupy points plus the pacifist bonus', () => {
	const [result] = scoreGame([move(1, 0, 0)], null);

	assert.equal(result.pacifist_bonus, true);
	assert.equal(result.bonus_points, 750);
	assert.equal(result.total_points, 1000 + 750);
	assert.equal(result.daily_rank, 1);
});

test('attack points and damage scale with the share of participants involved', () => {

	// 2 participants; player 1 hits player 2; 50% multiplier on attack and damage points
	const r = byUser(scoreGame([move(1, 0, 0, 1, 0), move(2, 1, 0)], null));

	assert.equal(r[1].players_hit, 1);
	assert.equal(r[1].attack_points, 500);
	assert.equal(r[1].pacifist_bonus, false);
	assert.equal(r[1].total_points, 1500);

	assert.equal(r[2].hits_received, 1);
	assert.equal(r[2].damage_points, 500);
	assert.equal(r[2].pacifist_bonus, false); // hit by 50% > 5% of participants
	assert.equal(r[2].total_points, 500);
});

test('self attacks are not counted', () => {
	const [result] = scoreGame([move(1, 0, 0, 0, 0)], null);

	assert.equal(result.players_hit, 0);
	assert.equal(result.hits_received, 0);
	assert.equal(result.total_points, 1000);
});

test('one attack hits every player on the hex, and ties share a rank', () => {

	// 3 participants; player 1 attacks (2, 0), players 2 and 3 occupy (2,0)
	const r = byUser(scoreGame([move(1, 0, 0, 2, 0), move(2, 2, 0), move(3, 2, 0)], null));

	assert.equal(r[1].players_hit, 2);
	assert.equal(r[1].attack_points, 667);
	assert.equal(r[2].damage_points, 333);
	assert.equal(r[3].damage_points, 333);

	assert.equal(r[1].daily_rank, 1);
	assert.equal(r[2].daily_rank, 2);
	assert.equal(r[3].daily_rank, 2);
});

test('pacifist hit by exactly 5% of participants keeps the bonus', () => {

	// 20 participants; one attacker, one victim, 18 bystanders; 1 hit = 5%
	const moves = [move(1, 0, 0), move(2, 1, 0, 0, 0), ...bystanders(18)];
	const r = byUser(scoreGame(moves, null));

	assert.equal(r[1].pacifist_bonus, true);
	assert.equal(r[1].damage_points, 50);
	assert.equal(r[1].total_points, 1000 + 750 - 50);
});

test('pacifist hit by more than 5% of participants loses the bonus', () => {

	// 20 participants; 2 attackers, one victim, 17 bystanders; 2 hits = 10%
	const moves = [move(1, 0, 0), move(2, 1, 0, 0, 0), move(3, -1, 0, 0, 0), ...bystanders(17)];
	const r = byUser(scoreGame(moves, null));

	assert.equal(r[1].pacifist_bonus, false);
	assert.equal(r[1].damage_points, 100);
	assert.equal(r[1].total_points, 900);
});

// with modifiers //////////////////////////////////////////////////////////////

test('double_pacifist doubles the bonus', () => {
	const [result] = scoreGame([move(1, 0, 0)], DOUBLE_PACIFIST);

	assert.equal(result.bonus_points, 1500);
	assert.equal(result.total_points, 2500);
});

test('heavy_retaliation multiplies damage only for attackers hit by more than 30%', () => {

	// 3 participants; players 1 and 2 attack each other; player 3 also attacks 1
	const moves = [move(1, 0, 0, 1, 0), move(2, 1, 0, 0, 0), move(3, 2, 0, 0, 0)];
	const normal = byUser(scoreGame(moves, null));
	const heavy = byUser(scoreGame(moves, HEAVY_RETALIATION));

	// player 1 is hit by 2/3: 667 normally, x1.5 = 1000
	assert.equal(normal[1].damage_points, 667);
	assert.equal(heavy[1].damage_points, 1000);

	// player 2 is hit by 1/3 (> 30%): 333 normally, x1.5 = 500
	assert.equal(normal[2].damage_points, 333);
	assert.equal(heavy[2].damage_points, 500);

	// player 3 is not hit at all
	assert.equal(normal[3].damage_points, 0);
	assert.equal(heavy[3].damage_points, 0);
});

test('heavy_retaliation does not multiply damage for pacifists', () => {

	// 3 participants; player 1 is a pacifist; players 2 and 3 attack player 1
	const moves = [move(1, 0, 0), move(2, 1, 0, 0, 0), move(3, 2, 0, 0, 0)];
	const r = byUser(scoreGame(moves, HEAVY_RETALIATION));

	assert.equal(r[1].damage_points, 667);
});

test('splash_attack also hits adjacent hexes, but not 2 away', () => {

	// 4 participants; attack on (0, 0), player 2 is on it, player 3 is adjacent, player 4 is 2 hexes away
	const moves = [move(1, 5, -5, 0, 0), move(2, 0, 0), move(3, 1, -1), move(4, 2, 0)];
	const normal = byUser(scoreGame(moves, null));
	const splash = byUser(scoreGame(moves, SPLASH_ATTACK));

	// players hit
	assert.equal(normal[1].players_hit, 1);
	assert.equal(splash[1].players_hit, 2);

	// hits received
	assert.equal(splash[3].hits_received, 1);
	assert.equal(splash[4].hits_received, 0);
});

test('splash_attack does not hit the attacker when standing next to the target', () => {
	const moves = [move(1, 1, 0, 0, 0), move(2, 0, 0)];
	const r = byUser(scoreGame(moves, SPLASH_ATTACK));

	assert.equal(r[1].hits_received, 0);
	assert.equal(r[1].players_hit, 1);
});
