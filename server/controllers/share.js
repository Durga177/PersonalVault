import bcrypt from 'bcryptjs';
import { Project } from '../models/Project.js';
import { ProjectMedia } from '../models/ProjectMedia.js';
import { SharedProject } from '../models/SharedProject.js';
import { File } from '../models/File.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { randomToken, sha256 } from '../utils/crypto.js';
import { shareSchema } from '../validators/index.js';
import { streamFile } from './files.js';

export const createShare = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const project = await Project.findOne({ _id: req.params.id, userId });
  if (!project) throw new ApiError(404, 'Not found');
  const { allowedFields, expiresAt, password } = shareSchema.parse(req.body);
  await SharedProject.updateMany({ projectId: project._id, userId, isActive: true }, { isActive: false }); // one live link per project
  const token = randomToken(); // 256 bits, shown to the owner exactly once
  await SharedProject.create({
    userId, projectId: project._id, shareTokenHash: sha256(token), allowedFields, expiresAt: expiresAt || null,
    passwordHash: password ? await bcrypt.hash(password, 10) : null,
  });
  res.status(201).json({ token, path: `/shared/${token}` });
});

export const shareStatus = asyncHandler(async (req, res) => {
  const s = await SharedProject.findOne({ projectId: req.params.id, userId: req.user._id, isActive: true }).lean();
  res.json({ shared: !!s, allowedFields: s?.allowedFields || [], expiresAt: s?.expiresAt || null, hasPassword: !!s?.passwordHash });
});

export const revokeShare = asyncHandler(async (req, res) => {
  await SharedProject.updateMany({ projectId: req.params.id, userId: req.user._id }, { isActive: false });
  res.json({ ok: true });
});

async function resolveShare(req) {
  const share = await SharedProject.findOne({ shareTokenHash: sha256(req.params.token), isActive: true });
  if (!share || (share.expiresAt && share.expiresAt < new Date())) throw new ApiError(404, 'This link is invalid, expired or revoked');
  if (share.passwordHash) {
    const pw = req.headers['x-share-password'];
    if (!pw) throw new ApiError(401, 'Password required', { passwordRequired: true });
    if (!(await bcrypt.compare(String(pw), share.passwordHash))) throw new ApiError(401, 'Incorrect password', { passwordRequired: true });
  }
  return share;
}

export const viewShared = asyncHandler(async (req, res) => {
  const share = await resolveShare(req);
  const p = await Project.findById(share.projectId).lean();
  if (!p) throw new ApiError(404, 'Project not found');
  const allow = new Set(share.allowedFields);
  const out = { title: p.title, shortDescription: p.shortDescription, category: p.category, startDate: p.startDate, endDate: p.endDate };
  for (const f of ['description', 'problemStatement', 'objective', 'technologies', 'contribution']) if (allow.has(f)) out[f] = p[f];
  if (allow.has('links')) out.links = { github: p.githubUrl, live: p.liveUrl, documentation: p.documentationUrl };
  if (allow.has('media')) {
    const media = await ProjectMedia.find({ projectId: p._id, mediaType: { $in: ['image', 'video'] } }).populate('file', 'originalName mime kind').lean();
    out.media = media.map((m) => ({ id: m.file._id, mediaType: m.mediaType, caption: m.caption, mime: m.file.mime }));
  }
  res.json({ project: out, owner: undefined });
});

export const sharedFile = asyncHandler(async (req, res) => {
  const share = await resolveShare(req);
  if (!share.allowedFields.includes('media')) throw new ApiError(404, 'Not found');
  const media = await ProjectMedia.findOne({ projectId: share.projectId, file: req.params.fileId, mediaType: { $in: ['image', 'video'] } });
  if (!media) throw new ApiError(404, 'Not found');
  const file = await File.findById(req.params.fileId);
  if (!file) throw new ApiError(404, 'Not found');
  await streamFile(file, res);
});
