import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { File } from '../models/File.js';
import { Certificate } from '../models/Certificate.js';
import { Resume } from '../models/Resume.js';
import { Internship } from '../models/Internship.js';
import { InternshipDocument } from '../models/InternshipDocument.js';
import { Project } from '../models/Project.js';
import { ProjectMedia } from '../models/ProjectMedia.js';
import { Event } from '../models/Event.js';
import { Link } from '../models/Link.js';
import { SharedProject } from '../models/SharedProject.js';
import { Activity } from '../models/Activity.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { authSchemas } from '../validators/index.js';
import { issueOtp, checkOtp } from '../services/auth/otp.js';
import { setAuthCookie, clearAuthCookie, COOKIE } from '../middleware/auth.js';
import { releaseFiles } from '../services/files.js';

const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, profileImage: u.profileImage, profile: u.profile, preferences: u.preferences, createdAt: u.createdAt });
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10);

export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = authSchemas.register.parse(req.body);
  const passwordHash = await bcrypt.hash(password, 12);
  let user = await User.findOne({ email });
  if (user?.emailVerified) throw new ApiError(409, 'An account with this email already exists');
  if (user) {
    user.name = name;
    user.passwordHash = passwordHash;
    await user.save();
  } else {
    user = await User.create({ name, email, passwordHash });
  }
  await issueOtp(user, 'verify');
  res.status(201).json({ message: 'Verification code sent', email });
});

export const verifyOtp = asyncHandler(async (req, res) => {
  const { email, otp } = authSchemas.verify.parse(req.body);
  const user = await checkOtp(email, 'verify', otp);
  user.emailVerified = true;
  await user.save();
  setAuthCookie(res, user);
  res.json({ user: publicUser(user) });
});

export const resendOtp = asyncHandler(async (req, res) => {
  const { email } = authSchemas.email.parse(req.body);
  const user = await User.findOne({ email });
  if (user && !user.emailVerified) await issueOtp(user, 'verify');
  res.json({ message: 'If the account exists, a new code has been sent' });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = authSchemas.login.parse(req.body);
  const user = await User.findOne({ email }).select('+passwordHash');
  const ok = await bcrypt.compare(password, user?.passwordHash || DUMMY_HASH);
  if (!user || !ok) throw new ApiError(401, 'Invalid email or password');
  if (!user.emailVerified) throw new ApiError(403, 'Please verify your email first', { code: 'EMAIL_NOT_VERIFIED', email });
  setAuthCookie(res, user);
  res.json({ user: publicUser(user) });
});

export const logout = asyncHandler(async (req, res) => {
  try {
    const p = jwt.verify(req.cookies?.[COOKIE] || '', env.jwtSecret);
    await User.updateOne({ _id: p.sub }, { $inc: { tokenVersion: 1 } }); // invalidates every session
  } catch {
    /* already logged out */
  }
  clearAuthCookie(res);
  res.json({ ok: true });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = authSchemas.email.parse(req.body);
  const user = await User.findOne({ email });
  if (user?.emailVerified) await issueOtp(user, 'reset');
  res.json({ message: 'If the account exists, a reset code has been sent' });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { email, otp, password } = authSchemas.reset.parse(req.body);
  const user = await checkOtp(email, 'reset', otp);
  user.passwordHash = await bcrypt.hash(password, 12);
  user.tokenVersion += 1;
  await user.save();
  res.json({ message: 'Password updated. Please log in.' });
});

export const me = (req, res) => res.json({ user: publicUser(req.user) });

export const updateMe = asyncHandler(async (req, res) => {
  const data = z.object({
    name: z.string().trim().min(2).max(100).optional(),
    profile: z.object({ phone: z.string().max(40).optional(), college: z.string().max(200).optional(), degree: z.string().max(200).optional(), skills: z.array(z.string().max(60)).max(60).optional(), links: z.array(z.string().max(300)).max(20).optional() }).optional(),
  }).parse(req.body);
  if (data.name) req.user.name = data.name;
  if (data.profile) req.user.profile = { ...(req.user.profile?.toObject?.() || {}), ...data.profile };
  await req.user.save();
  res.json({ user: publicUser(req.user) });
});

export const deleteAccount = asyncHandler(async (req, res) => {
  const { password } = z.object({ password: z.string().min(1) }).parse(req.body);
  const u = await User.findById(req.user._id).select('+passwordHash');
  if (!(await bcrypt.compare(password, u.passwordHash))) throw new ApiError(401, 'Incorrect password');
  const userId = u._id;
  const files = await File.find({ userId }).select('_id');
  await releaseFiles(userId, files.map((f) => f._id)); // deletes stored objects too
  await Promise.all([Certificate, Resume, Internship, InternshipDocument, Project, ProjectMedia, Event, Link, SharedProject, Activity, File].map((M) => M.deleteMany({ userId })));
  await u.deleteOne();
  clearAuthCookie(res);
  res.json({ ok: true });
});
