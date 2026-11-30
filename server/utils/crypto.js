import crypto from 'crypto';
import { env } from '../config/env.js';

export const sha256 = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');
export const hmac = (s) => crypto.createHmac('sha256', env.jwtSecret).update(String(s)).digest('hex');
export const randomToken = () => crypto.randomBytes(32).toString('base64url');
export const randomOtp = () => String(crypto.randomInt(100000, 1000000));
export const safeEqual = (a, b) => {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};
