import multer from 'multer';
import { env } from '../config/env.js';

// Memory storage + per-kind limit check in the controller (videos get a higher cap).
export const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: env.storage.maxVideoBytes, files: 1 } });
