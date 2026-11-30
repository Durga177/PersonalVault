import path from 'path';
import { File } from '../models/File.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { detectMime, kindOf } from '../utils/fileSignature.js';
import { getDriver, driverByName, newKey } from '../services/storage/index.js';
import { releaseFiles } from '../services/files.js';

const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'application/pdf': '.pdf', 'video/mp4': '.mp4', 'video/webm': '.webm' };
const ALLOWED = {
  any: Object.keys(EXT),
  image: ['image/jpeg', 'image/png'],
  pdf: ['application/pdf'],
  doc: ['image/jpeg', 'image/png', 'application/pdf'],
  media: ['image/jpeg', 'image/png', 'video/mp4', 'video/webm'],
};

export const uploadFile = asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, 'No file uploaded');
  const userId = req.user._id;
  const clientOpId = typeof req.body.clientOpId === 'string' ? req.body.clientOpId.slice(0, 80) : undefined;
  if (clientOpId) {
    const dup = await File.findOne({ userId, clientOpId });
    if (dup) return res.status(200).json({ file: publicFile(dup), duplicate: true });
  }
  const allow = ALLOWED[req.body.allow] || ALLOWED.doc;
  const mime = detectMime(req.file.buffer); // trust content, not the declared type
  if (!mime || !allow.includes(mime)) throw new ApiError(415, 'Unsupported or mismatched file type');
  const kind = kindOf(mime);
  const limit = kind === 'video' ? env.storage.maxVideoBytes : env.storage.maxFileBytes;
  if (req.file.size > limit) throw new ApiError(413, `File too large (max ${Math.round(limit / 1048576)} MB)`);
  const [{ used = 0 } = {}] = await File.aggregate([{ $match: { userId } }, { $group: { _id: null, used: { $sum: '$size' } } }]);
  if (used + req.file.size > env.storage.quotaBytes) throw new ApiError(413, 'Storage quota exceeded');

  const driver = await getDriver();
  const key = newKey(userId, EXT[mime]);
  await driver.put(key, req.file.buffer, mime);
  const name = path.basename(req.file.originalname || 'file').replace(/[^\w.\- ]+/g, '_').slice(0, 120);
  const file = await File.create({ userId, key, originalName: name, mime, kind, size: req.file.size, provider: driver.name, clientOpId });
  res.status(201).json({ file: publicFile(file) });
});

export const publicFile = (f) => ({ _id: f._id, originalName: f.originalName, mime: f.mime, kind: f.kind, size: f.size });

export async function streamFile(file, res, { download = false } = {}) {
  const driver = await driverByName(file.provider);
  const stream = await driver.stream(file.key);
  res.setHeader('Content-Type', file.mime);
  res.setHeader('Content-Length', file.size);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'private, max-age=300');
  const safeName = encodeURIComponent(file.originalName);
  res.setHeader('Content-Disposition', `${download ? 'attachment' : 'inline'}; filename*=UTF-8''${safeName}`);
  stream.on('error', () => res.destroy());
  stream.pipe(res);
}

export const getFile = asyncHandler(async (req, res) => {
  const file = await File.findOne({ _id: req.params.id, userId: req.user._id });
  if (!file) throw new ApiError(404, 'File not found');
  await streamFile(file, res, { download: req.query.download === '1' });
});

export const deleteFile = asyncHandler(async (req, res) => {
  await releaseFiles(req.user._id, [req.params.id]);
  res.json({ ok: true });
});
