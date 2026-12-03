// profile endpoints
//
// IMPORTANT: endpoints assume user inputs have already been
//            processed by middleware and are safe to use directly
//
// IMPORTANT: writes only ever target the session user; thus, the '/me/'
//            routes must stay above the '/:userId/' routes to avoid
//            matching 'me' as a user id
//
// AI-assisted

import express from 'express';
import path from 'node:path';

import HexfallDb from '#root/db/db.mjs';
import { logError } from '#root/util/logger.mjs';
import { AVATAR_DIR } from '#root/util/paths.mjs';
import { deleteFile } from '#root/util/files.mjs';
import { toUserProfile, toMyProfile } from '#root/util/db.mjs';

import { requireSession } from '#root/middleware/auth/session.mjs';
import { uploadLimiter } from '#root/middleware/rateLimit.mjs';
import uploadAvatar from '#root/middleware/profile/avatar.mjs';
import { validateUserId, validateProfileFields } from '#root/middleware/profile/fields.mjs';

const ProfileRouter = express.Router();

// session user endpoints //////////////////////////////////

// user inputs: NONE
//
// the session user's own profile
ProfileRouter.get('/me/', requireSession, async (req, res) => {

	try {
		const [user] = await HexfallDb`
			select id, username, status, about_me, avatar_path, created_at, discord_id
			from users
			where id = ${req.session.userId}
		`;

		if (!user) return res.status(404).json('profile not found');

		return res.json(toMyProfile(user));

	} catch (err) {
		logError('failed to fetch current profile', err);
		return res.status(500).json('failed to fetch current profile');
	}
});

// user inputs: status, about_me
//
// both fields are optional; an omitted field keeps its current value, and an
// empty string clears it
ProfileRouter.patch('/me/', requireSession, uploadLimiter, validateProfileFields, async (req, res) => {

	const { status, about_me } = req.body;

	// nothing to write
	if (status === undefined && about_me === undefined) {
		return res.status(400).json('bad request');
	}

	try {
		const [user] = await HexfallDb`
			update users set
				status   = coalesce(${status ?? null}, status),
				about_me = coalesce(${about_me ?? null}, about_me)
			where id = ${req.session.userId}
			returning id, username, status, about_me, avatar_path, created_at, discord_id
		`;

		if (!user) return res.status(404).json('profile not found');

		return res.json(toMyProfile(user));

	} catch (err) {
		logError('failed to update profile', err);
		return res.status(500).json('failed to update profile');
	}
});

// user inputs: avatar
ProfileRouter.put('/me/avatar/', requireSession, uploadLimiter, uploadAvatar, async (req, res) => {

	// no file came through, or fileFilter rejected the type
	if (!req.file) {
		return res.status(400).json('avatar must be a png, jpeg, or webp file');
	}

	try {
		// record the avatar being replaced, to remove its file later
		const [existing] = await HexfallDb`
			select avatar_path
			from users
			where id = ${req.session.userId}
		`;

		if (!existing) {
			// clean up multer upload on missing profile
			await deleteFile(AVATAR_DIR, req.file.filename);
			return res.status(404).json('profile not found');
		}

		// saving the new avatar
		const [user] = await HexfallDb`
			update users set avatar_path = ${req.file.filename}
			where id = ${req.session.userId}
			returning id, username, status, about_me, avatar_path, created_at, discord_id
		`;

		// delete replaced avatar file
		await deleteFile(AVATAR_DIR, existing.avatar_path);

		return res.json(toMyProfile(user));

	} catch (err) {
		// clean up multer upload on error
		await deleteFile(AVATAR_DIR, req.file.filename);

		logError('failed to save avatar', err);
		return res.status(500).json('failed to save avatar');
	}
});

// user inputs: NONE
ProfileRouter.delete('/me/avatar/', requireSession, async (req, res) => {

	try {
		// the file to delete
		const [existing] = await HexfallDb`
			select avatar_path
			from users
			where id = ${req.session.userId}
		`;

		if (!existing) return res.status(404).json('profile not found');

		const [user] = await HexfallDb`
			update users set avatar_path = null
			where id = ${req.session.userId}
			returning id, username, status, about_me, avatar_path, created_at, discord_id
		`;

		await deleteFile(AVATAR_DIR, existing.avatar_path);

		return res.json(toMyProfile(user));

	} catch (err) {
		logError('failed to remove avatar', err);
		return res.status(500).json('failed to remove avatar');
	}
});

// public read endpoints ///////////////////////////////////

// user inputs: userId
//
// any visitor can view a profile
ProfileRouter.get('/:userId/', validateUserId, async (req, res) => {

	try {
		const [user] = await HexfallDb`
			select id, username, status, about_me, avatar_path, created_at
			from users
			where id = ${req.params.userId}
		`;

		if (!user) return res.status(404).json('profile not found');

		return res.json(toUserProfile(user));

	} catch (err) {
		logError('failed to fetch profile', err);
		return res.status(500).json('failed to fetch profile');
	}
});

// user inputs: userId
//
// serves the profile image file itself
ProfileRouter.get('/:userId/avatar/', validateUserId, async (req, res) => {

	try {
		const [user] = await HexfallDb`
			select avatar_path
			from users
			where id = ${req.params.userId}
		`;

		if (!user || !user.avatar_path) return res.status(404).json('avatar not found');

		// ensure clients validate with server about resource
		res.set('Cache-Control', 'no-cache');

		// basename to ensure sent file is under the avatar directory
		return res.sendFile(path.join(AVATAR_DIR, path.basename(user.avatar_path)));

	} catch (err) {
		logError('failed to fetch avatar', err);
		return res.status(500).json('failed to fetch avatar');
	}
});

export default ProfileRouter;
