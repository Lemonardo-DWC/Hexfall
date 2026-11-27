// middleware function for checking 'state' parameter for discord oauth

import 'dotenv/config';

// validates the state attached to the request against the state stored in user session
function checkState(req, res, next) {

	const { state } = req.query;
	const expectedState = req.session.oauthState;

	// remove state from session memory
	delete req.session.oauthState;

	// state is missing or bad
	if (!state || !expectedState || state !== expectedState) {
		return res.redirect(`${process.env.FRONTEND_URL}/`);
	}

	// no problem, proceed
	return next();
}

export default checkState;
