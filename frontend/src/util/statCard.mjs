// draws a player's stat card on a canvas and downloads it as a PNG
//
// this is done client-side
//
// AI-assisted

// dimensions and fonts
const W = 1200, H = 630;
const PAD = 72;
const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

const COLOR = {
	bg: '#111113',
	text: '#f4f4f5',
	muted: '#8b8b93',
	faint: '#2a2a2e',             // divider lines, avatar fallback
};

// draws the card; returns the canvas
async function drawStatCard(canvas, profile, stats) {

	// canvas dimensions
	canvas.width = W;
	canvas.height = H;

	// create a 2d rendering context
	const ctx = canvas.getContext('2d');

	await document.fonts.ready; // a promise that resolves once fonts are done loading
	const avatar = profile.avatar_url ? await loadImage(profile.avatar_url).catch(() => null) : null;

	// card background ////////////////////////////////////////
	ctx.fillStyle = COLOR.bg;
	ctx.fillRect(0, 0, W, H);

	// header /////////////////////////////////////////////////

	// avatar
	drawAvatar(ctx, avatar, profile.username, PAD, PAD, 112);

	// username
	ctx.textAlign = 'left';
	ctx.textBaseline = 'alphabetic';
	ctx.fillStyle = COLOR.text;
	ctx.font = `600 52px ${FONT}`;
	ctx.fillText(truncate(ctx, profile.username, 640), PAD + 144, PAD + 58);

	// status
	if (profile.status) {
		ctx.fillStyle = COLOR.muted;
		ctx.font = `400 26px ${FONT}`;
		ctx.fillText(truncate(ctx, profile.status, 640), PAD + 144, PAD + 100);
	}

	// percentile
	const top = topPercent(stats.percentile);
	if (top) {

		// label
		ctx.textAlign = 'right';
		ctx.fillStyle = COLOR.muted;
		ctx.font = `500 20px ${FONT}`;
		ctx.fillText('PERCENTILE', W - PAD, PAD + 22);

		// stat
		ctx.fillStyle = COLOR.text;
		ctx.font = `600 52px ${FONT}`;
		ctx.fillText(`Top ${top}%`, W - PAD, PAD + 82);
	}

	// career rows ////////////////////////////////////////////
	divider(ctx, 238);
	statRow(ctx, 262, [
		['Games played', stats.career_games_played],
		['Attacks landed', stats.career_attacks_landed],
		['Hits received', stats.career_attacks_received],
		['Avg week', stats.average_weekly_score],
		['Best week', stats.highest_weekly_score],
	]);

	divider(ctx, 392);
	statRow(ctx, 416, [
		['#1 finishes', stats.top_1_finishes],
		['Top 50', stats.top_50_finishes],
		['Top 150', stats.top_150_finishes],
		['Top 500', stats.top_500_finishes],
		['Worst week', stats.lowest_weekly_score],
	]);

	// footer ///////////////////////////////////////////
	ctx.textAlign = 'left';
	ctx.fillStyle = COLOR.muted;
	ctx.font = `600 18px ${FONT}`;
	ctx.fillText('HEXFALL', PAD, H - 48);

	return canvas;
}

// draws the card on an offscreen canvas and downloads it
export async function downloadStatCard(profile, stats) {

	// draw stat card onto a new canvas HTML element (never rendered on the page)
	const canvas = await drawStatCard(document.createElement('canvas'), profile, stats);

	// create Blob object representing the image on 'canvas'
	const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));

	// create a Blob URL to download locally generated stat card
	const url = URL.createObjectURL(blob);

	// create an anchor element with the Blob URL containing the stat card image
	// to use its download property to download the stat card image for the user
	const a = document.createElement('a');
	a.href = url;
	a.download = `hexfall-${profile.username}.png`; // download with custom file name
	a.click(); // click on this link
	URL.revokeObjectURL(url); // release reference to the generated stat card image blob
}

// a row of label/value pairs in equal-width columns across the card
function statRow(ctx, y, items) {
	
	// evenly distribute the row's space for each item (space / numItems)
	const colW = (W - PAD * 2) / items.length;

	// iterate through each item
	items.forEach(([label, value], i) => {
		const x = PAD + i * colW; // x-axis offset
		ctx.textAlign = 'left';

		// label
		ctx.fillStyle = COLOR.muted;
		ctx.font = `500 20px ${FONT}`;
		ctx.fillText(label.toUpperCase(), x, y + 22);

		// value
		ctx.fillStyle = COLOR.text;
		ctx.font = `600 44px ${FONT}`;
		ctx.fillText(value == null ? '—' : value.toLocaleString('en-US'), x, y + 80);
	});
}

// thin full-width line
function divider(ctx, y) {
	ctx.fillStyle = COLOR.faint;
	ctx.fillRect(PAD, y, W - PAD * 2, 2); // (x, y, width, height)
}

// avatar clipped to a circle, or the username's first letter
function drawAvatar(ctx, avatar, username, x, y, size) {
	ctx.save();         // saves canvas state onto a stack
	ctx.beginPath();    // create new path
	ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2); // circle path
	ctx.clip();         // turns the path into a circular clipping region to draw the avatar image in

	if (avatar) {
		ctx.drawImage(avatar, x, y, size, size); // draw avatar
	} else {

		// no avatar, draw username's first letter
		ctx.fillStyle = COLOR.faint;    // background color
		ctx.fillRect(x, y, size, size); // draw background
		ctx.fillStyle = COLOR.text;     // letter color
		ctx.font = `600 48px ${FONT}`;  // letter font weight, size, family
		ctx.textAlign = 'center';       // text alignment
		ctx.textBaseline = 'middle';    // baseline alignment
		ctx.fillText(username[0].toUpperCase(), x + size / 2, y + size / 2 + 2); // draw letter
	}

	ctx.restore(); // restore canvas state to the earlier save (want to remove the circle clip)
}

// converts percentile into top percentage of players, kept as at least 1% to indicate the best
function topPercent(percentile) {
	return percentile == null ? null : Math.max(1, Math.round((1 - percentile) * 100));
}

// wrap image constructor in a promise to await the process of loading
// the user's avatar image from the backend
function loadImage(src) {
	return new Promise((resolve, reject) => {
		const img = new Image();
		img.onload = () => resolve(img);
		img.onerror = reject;
		img.src = src;
	});
}

// shortens text with '…' until it fits maxWidth pixels
function truncate(ctx, text, maxWidth) {
	if (ctx.measureText(text).width <= maxWidth) return text;
	while (text.length && ctx.measureText(text + '…').width > maxWidth) text = text.slice(0, -1);
	return text + '…';
}
