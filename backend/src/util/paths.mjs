// filesystem paths used by the backend

import path from 'node:path';

// root upload directory ///////////////////////////////////
//
// production:  uses location set by UPLOAD_DIR environment variable
// development: uses ../uploads (/backend/uploads)
//
// IMPORTANT: run the backend app from backend/src, the development
//            path resolves against the working directory
export const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR ?? '../uploads');

// subdirectories //////////////////////////////////////////

// avatars
export const AVATAR_DIR = path.join(UPLOAD_DIR, 'avatar');
