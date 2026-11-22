// overlay: a semi-transparent layer over the page holding a card
// closes when clicking outside the card, or on any element with a data-close attribute

export function createOverlay(cardHtml, extraClass = '') {
	const overlay = document.createElement('div');
	overlay.className = `overlay ${extraClass}`.trim();
	overlay.innerHTML = cardHtml;

	const close = () => overlay.remove();

	// clicking the dark layer itself (not the card) closes the overlay
	overlay.addEventListener('click', function (e) {
		if (e.target === overlay) close();
	});

	overlay.querySelectorAll('[data-close]').forEach(function (el) {
		el.addEventListener('click', close);
	});

	document.body.append(overlay);

	return { overlay, close };
}
