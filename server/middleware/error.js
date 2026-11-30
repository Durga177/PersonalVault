import { ZodError } from 'zod';
import { env } from '../config/env.js';

export const notFound = (_req, res) => res.status(404).json({ message: 'Not found' });

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      message: 'Validation failed',
      errors: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    });
  }
  if (err.name === 'CastError') return res.status(400).json({ message: 'Invalid id' });
  if (err.code === 11000) return res.status(409).json({ message: 'Duplicate record' });
  if (err.name === 'MulterError') return res.status(413).json({ message: err.code === 'LIMIT_FILE_SIZE' ? 'File too large' : err.message });
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ message: status >= 500 && env.isProd ? 'Server error' : err.message, ...(err.extra || {}) });
}
