import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const COOKIE = 'pv_token';

export function setAuthCookie(res, user) {
  const token = jwt.sign({ sub: String(user._id), tv: user.tokenVersion }, env.jwtSecret, { expiresIn: `${env.jwtExpiresDays}d` });
  res.cookie(COOKIE, token, {
    httpOnly: true,
    secure: env.isProd,
    sameSite: 'lax',
    maxAge: env.jwtExpiresDays * 24 * 3600 * 1000,
    path: '/',
  });
}
export const clearAuthCookie = (res) => res.clearCookie(COOKIE, { httpOnly: true, secure: env.isProd, sameSite: 'lax', path: '/' });

export const requireAuth = asyncHandler(async (req, _res, next) => {
  const token = req.cookies?.[COOKIE];
  if (!token) throw new ApiError(401, 'Authentication required');
  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch {
    throw new ApiError(401, 'Session expired, please log in again');
  }
  const user = await User.findById(payload.sub);
  if (!user || user.tokenVersion !== payload.tv) throw new ApiError(401, 'Session is no longer valid');
  if (!user.emailVerified) throw new ApiError(403, 'Email not verified', { code: 'EMAIL_NOT_VERIFIED' });
  req.user = user;
  next();
});
