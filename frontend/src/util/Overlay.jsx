// helper to create a semi-transparent overlay to hold cards
//
// cards themselves call onClose with a button to exit the overlay
// the same onClose function should be passed to Overlay to exit
// the overlay by clicking outside the card

import { createPortal } from 'react-dom';

export default function Overlay({ onClose, extraClasses = '', children }) {

	// close on clicking on the semi-transparent layer itself, not the children component
	function handleClick(e) {
		if (e.target === e.currentTarget) {
			onClose();
		}
	}

	// render into document.body
	return createPortal(
		<div className={`overlay ${extraClasses}`.trim()} onClick={handleClick}>
			{children}
		</div>,
		document.body,
	);
}
