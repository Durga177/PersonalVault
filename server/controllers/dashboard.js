import { Certificate } from '../models/Certificate.js';
import { Internship } from '../models/Internship.js';
import { Project } from '../models/Project.js';
import { Event } from '../models/Event.js';
import { Activity } from '../models/Activity.js';
import { File } from '../models/File.js';
import { env } from '../config/env.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { buildTimeline } from '../services/timeline/index.js';

export const stats = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const [projects, internships, events, certificates, achievements, courses] = await Promise.all([
    Project.countDocuments({ userId }),
    Internship.countDocuments({ userId }),
    Event.countDocuments({ userId }),
    Certificate.countDocuments({ userId }), // all categories; brochures/posters are event media, never counted
    Certificate.countDocuments({ userId, category: 'achievement' }),
    Certificate.countDocuments({ userId, category: 'course' }),
  ]);
  res.json({ projects, internships, events, certificates, achievements, courses });
});

export const recentActivity = asyncHandler(async (req, res) => {
  const items = await Activity.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(10).lean();
  res.json({ items });
});

export const timelinePreview = asyncHandler(async (req, res) => {
  res.json({ items: (await buildTimeline(req.user._id)).slice(0, 6) });
});

export const storage = asyncHandler(async (req, res) => {
  const [row] = await File.aggregate([{ $match: { userId: req.user._id } }, { $group: { _id: null, used: { $sum: '$size' }, count: { $sum: 1 } } }]);
  res.json({ usedBytes: row?.used || 0, fileCount: row?.count || 0, quotaBytes: env.storage.quotaBytes });
});

export const timeline = asyncHandler(async (req, res) => {
  res.json({ items: await buildTimeline(req.user._id, { type: String(req.query.type || ''), year: req.query.year }) });
});
