// middleware function for handling avatar uploads

import multer from 'multer';
import { mkdirSync } from 'node:fs';
import { randomUUID } from 'node:crypto';

import { logError } from '#root/util/logger.mjs';
import { AVATAR_DIR } from '#root/util/paths.mjs';

const MAX_AVATAR_BYTES = 5 * 1024 * 1024; // 5MB

// accepted image types, mapped to the extension the file is stored with
const AVATAR_TYPES = {
	'image/png':  '.png',
	'image/jpeg': '.jpg',
	'image/webp': '.webp',
};

// set up avatar upload directory
mkdirSync(AVATAR_DIR, { recursive: true });

// multer configuration
const avatarUpload = multer({
	storage: multer.diskStorage({

		// directory to store avatar uploads
		destination: (req, file, cb) => cb(null, AVATAR_DIR),

		// give random filename to each upload; extension comes from the mime type, multer doesnt append it automatically
		filename: (req, file, cb) => cb(null, `${randomUUID()}${AVATAR_TYPES[file.mimetype]}`),
	}),

	// limit number of uploaded files and file size
	limits: { fileSize: MAX_AVATAR_BYTES, files: 1 },

	// filter allowed files
	fileFilter: (req, file, cb) => cb(null, Boolean(AVATAR_TYPES[file.mimetype])),
});

// multer middleware wrapper to handle upload errors
function uploadAvatar(req, res, next) {
	avatarUpload.single('avatar')(req, res, (err) => {

		// multer error
		if (err instanceof multer.MulterError) {
			if (err.code == 'LIMIT_FILE_SIZE') return res.status(413).json('avatar file size is too large (max 5MB)');
			return res.status(400).json('bad request');
		}

		// any other error
		if (err) {
			logError('failed to upload avatar', err);
			return res.status(500).json('failed to upload avatar');
		}

		next();
	});
}

export default uploadAvatar;
