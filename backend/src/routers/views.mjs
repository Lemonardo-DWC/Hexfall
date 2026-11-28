// endpoints for the derived views in internal/db/02_views.sql
//
// IMPORTANT: endpoints assume user inputs have already been
//            processed by middleware and are safe to use directly
//
// AI-assisted

import express from 'express';
import { matchedData } from 'express-validator';

import HexfallDb from '#root/db/db.mjs';
import { logError } from '#root/util/logger.mjs';
import { toUserStats, toLeaderboardEntry } from '#root/util/db.mjs';

import { validateUserId, validatePage } from '#root/middleware/view/params.mjs';

const ViewRouter = express.Router();

// leaderboard standings per page
const PAGE_SIZE = 50;

// user inputs: userId
//
// gets the career stats of a player
ViewRouter.get('/stats/:userId/', validateUserId, async (req, res) => {

	try {
		const [stats] = await HexfallDb`
			select s.user_id,
			       s.career_attacks_landed::int   as career_attacks_landed,
			       s.career_attacks_received::int as career_attacks_received,
			       s.career_games_played::int     as career_games_played,
			       s.top_1_finishes::int          as top_1_finishes,
			       s.top_50_finishes::int         as top_50_finishes,
			       s.top_150_finishes::int        as top_150_finishes,
			       s.top_500_finishes::int        as top_500_finishes,
			       s.average_weekly_score,
			       s.highest_weekly_score,
			       s.lowest_weekly_score,
			       p.percentile
			from user_stats s
			left join user_percentile p on p.user_id = s.user_id
			where s.user_id = ${req.params.userId}
		`;

		if (!stats) return res.status(404).json('user not found');

		return res.json(toUserStats(stats));

	} catch (err) {
		logError('failed to fetch user stats', err);
		return res.status(500).json('failed to fetch user stats');
	}
});

// user inputs: page
//
// gets a page of the current week's leaderboard
ViewRouter.get('/leaderboard/', validatePage, async (req, res) => {

	// fallback to page one
	const { page = 1 } = matchedData(req);

	try {
		// always selecting one extra row to determine if another page follows
		const standings = await HexfallDb`
			select week_start::text as week_start, user_id, username,
			       total_points, games_played, rank::int as rank, final_rank
			from weekly_leaderboard
			where week_start = date_trunc('week', current_date::timestamp)::date
			order by rank, username
			limit ${PAGE_SIZE + 1} offset ${(page - 1) * PAGE_SIZE}
		`;

		// adjust rows to page size
		const hasNext = standings.length > PAGE_SIZE;
		const entries = hasNext ? standings.slice(0, PAGE_SIZE) : standings;

		return res.json({
			// null before the week has any results, or when paged past the end
			week_start: entries[0]?.week_start ?? null,
			page:       page,
			page_size:  PAGE_SIZE,
			has_next:   hasNext,
			entries:    entries.map(toLeaderboardEntry),
		});

	} catch (err) {
		logError('failed to fetch leaderboard', err);
		return res.status(500).json('failed to fetch leaderboard');
	}
});

export default ViewRouter;
