// scheduled resolution job:
//     resolves finished games, finalizes finished weeks, and creates upcoming games
//
// local dev:  from backend/src, npm run resolve
// production: cron runs it automatically through docker compose (see internal/ops/crontab)
//
// IMPORTANT: safe to run any number of times; each step only acts on what still needs to
//            be done; extra runs won't double count and missed resolutions are backfilled
//
// AI-assisted

import HexfallDb from '#root/db/db.mjs';
import { logError } from '#root/util/logger.mjs';
import formatTimeString from '#root/util/timeFormatter.mjs';
import { scoreGame, summarizeHexes } from '#root/game/scoring.mjs';

// logger to audit when this job runs
function log(msg) {
	console.log(`[${formatTimeString(Date.now())}] - [JOB] - ${msg}`);
}

// resolve every game past its cutoff that hasn't been resolved yet, oldest first
async function resolveOverdueGames() {
	const overdue = await HexfallDb`
		select id, game_date
		from games
		where status <> 'resolved' and cutoff_at <= now()
		order by game_date
	`;

	// iterate through overdue games, oldest first
	for (const { id, game_date } of overdue) {

		// all or nothing: if anything fails, the game stays unresolved for the next run
		const resolved = await HexfallDb.begin(async (sql) => {

			// lock the game row so two runs can't resolve the same game at once
			const [game] = await sql`
				select g.status, m.key as modifier_key, m.params as modifier_params
				from games g
				left join modifiers m on m.id = g.modifier_id
				where g.id = ${id}
				for update of g
			`;

			// another run resolved it while this one waited for the lock
			if (game.status === 'resolved') return null;

			// get moves submitted for this game
			const moves = await sql`
				select user_id, occupy_q, occupy_r, attack_q, attack_r
				from moves
				where game_id = ${id}
			`;

			// this game's modifier
			const modifier = game.modifier_key
				? { key: game.modifier_key, params: game.modifier_params }
				: null;

			// get results of this game
			const results = scoreGame(moves, modifier);

			if (results.length > 0) {
				await sql`insert into daily_results ${sql(results.map((r) => ({ game_id: id, ...r })))}`;

				// add today's points to each player's weekly total
				await sql`
					insert into weekly_results (week_start, user_id, total_points, games_played)
					select g.week_start, d.user_id, d.total_points, 1
					from daily_results d
					join games g on g.id = d.game_id
					where d.game_id = ${id}
					on conflict (week_start, user_id) do update set
						total_points = weekly_results.total_points + excluded.total_points,
						games_played = weekly_results.games_played + 1
				`;
			}

			// mark game as resolved
			await sql`
				update games set
					status            = 'resolved',
					resolved_at       = now(),
					participant_count = ${moves.length},
					replay            = ${sql.json({ modifier, hexes: summarizeHexes(moves, modifier) })}
				where id = ${id}
			`;

			return moves.length;
		});

		if (resolved !== null) {
			log(`resolved game ${id} (${game_date.toISOString().slice(0, 10)}) with ${resolved} moves`);
		}
	}
}

// freeze final ranks for weeks that are over and whose games are all resolved
async function finalizeFinishedWeeks() {
	const finalized = await HexfallDb`
		update weekly_results w
		set final_rank = r.rank
		from (
			select week_start, user_id,
			       rank() over (partition by week_start order by total_points desc) as rank
			from weekly_results
			where final_rank is null
			  and week_start < date_trunc('week', current_date::timestamp)::date
			  and not exists (
				select 1 from games g
				where g.week_start = weekly_results.week_start and g.status <> 'resolved'
			  )
		) r
		where w.week_start = r.week_start and w.user_id = r.user_id
		returning w.week_start
	`;

	const weeks = new Set(finalized.map((row) => row.week_start.toISOString().slice(0, 10)));
	for (const week of weeks) log(`finalized week of ${week}`);
}

// make sure today's and tomorrow's games exist, each with a random modifier
async function createUpcomingGames() {
	const created = await HexfallDb`
		insert into games (game_date, modifier_id, cutoff_at)
		select
			day,
			-- 'where day is not null' ties the subquery to each row, so each day gets its own random pick
			(select id from modifiers where day is not null order by random() limit 1),
			(day + 1)::timestamptz
		from (values (current_date), (current_date + 1)) as days(day)
		on conflict (game_date) do nothing
		returning id, game_date
	`;

	for (const game of created) {
		log(`created game ${game.id} (${game.game_date.toISOString().slice(0, 10)})`);
	}
}

try {
	log('started');
	await resolveOverdueGames();
	await finalizeFinishedWeeks();
	await createUpcomingGames();
	log('finished');
} catch (err) {
	logError('scheduled job failed', err);
	process.exitCode = 1;
} finally {
	await HexfallDb.end();
}
