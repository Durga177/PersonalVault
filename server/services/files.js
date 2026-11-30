import { File } from '../models/File.js';
import { driverByName } from './storage/index.js';

// Delete stored objects + metadata for the given file ids (owner-scoped).
export async function releaseFiles(userId, ids) {
  const list = (ids || []).filter(Boolean);
  if (!list.length) return;
  const files = await File.find({ _id: { $in: list }, userId });
  for (const f of files) {
    try {
      const d = await driverByName(f.provider);
      await d.remove(f.key);
    } catch (e) {
      console.error('storage delete failed', f.key, e.message);
    }
  }
  await File.deleteMany({ _id: { $in: files.map((f) => f._id) }, userId });
}

export async function assertOwnsFiles(userId, ids, ApiError) {
  const list = (ids || []).filter(Boolean).map(String);
  if (!list.length) return;
  const n = await File.countDocuments({ _id: { $in: list }, userId });
  if (n !== new Set(list).size) throw new ApiError(400, 'Invalid file reference');
}
