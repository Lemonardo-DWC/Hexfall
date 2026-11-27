// filesystem utilities for uploaded files

import path from 'node:path';
import { unlink } from 'node:fs/promises';

import { logError } from '#root/util/logger.mjs';

// removes an uploaded file
//
// IMPORTANT: only the basename of filename is used, so a stored filename can
//            never point outside dir
export async function deleteFile(dir, filename) {
	if (!filename) return;

	try {
		await unlink(path.join(dir, path.basename(filename)));
	} catch (err) {
		// file already gone, or never existed
		logError(`failed to remove file ${filename}`, err);
	}
}
