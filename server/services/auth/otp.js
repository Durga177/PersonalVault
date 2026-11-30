import { User } from '../../models/User.js';
import { ApiError } from '../../utils/ApiError.js';
import { hmac, randomOtp, safeEqual } from '../../utils/crypto.js';
import { sendOtpEmail } from './mailer.js';

const TTL_MS = 5 * 60 * 1000;
const COOLDOWN_MS = 60 * 1000;
const MAX_ATTEMPTS = 5;

export async function issueOtp(user, purpose) {
  const fresh = await User.findById(user._id).select('+otpLastSent');
  if (fresh.otpLastSent && Date.now() - fresh.otpLastSent.getTime() < COOLDOWN_MS) {
    const wait = Math.ceil((COOLDOWN_MS - (Date.now() - fresh.otpLastSent.getTime())) / 1000);
    throw new ApiError(429, `Please wait ${wait}s before requesting another code`);
  }
  const otp = randomOtp();
  fresh.otpHash = hmac(`${fresh._id}:${purpose}:${otp}`);
  fresh.otpExpires = new Date(Date.now() + TTL_MS);
  fresh.otpAttempts = 0;
  fresh.otpLastSent = new Date();
  fresh.otpPurpose = purpose;
  await fresh.save();
  await sendOtpEmail(fresh.email, otp, purpose);
}

export async function checkOtp(email, purpose, otp) {
  const user = await User.findOne({ email }).select('+otpHash +otpExpires +otpAttempts +otpPurpose');
  const bad = new ApiError(400, 'Invalid or expired code');
  if (!user || !user.otpHash || user.otpPurpose !== purpose) throw bad;
  if (user.otpExpires < new Date() || user.otpAttempts >= MAX_ATTEMPTS) throw new ApiError(400, 'Code expired or too many attempts - request a new one');
  user.otpAttempts += 1;
  const ok = safeEqual(user.otpHash, hmac(`${user._id}:${purpose}:${otp}`));
  if (!ok) {
    await user.save();
    throw bad;
  }
  user.otpHash = undefined;
  user.otpExpires = undefined;
  user.otpPurpose = undefined;
  user.otpAttempts = 0;
  return user; // caller saves after applying its change
}
