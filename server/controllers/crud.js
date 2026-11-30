import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { assertOwnsFiles, releaseFiles } from '../services/files.js';
import { logActivity } from '../services/activity.js';

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const FILE_SELECT = 'originalName mime size kind';

/**
 * Owner-scoped CRUD factory. Every query is filtered by req.user._id, so a user can never
 * read or modify another user's record (ownership is enforced on the backend).
 */
export function makeCrud({ Model, type, schema, search = [], filters = [], dateField = 'createdAt', fileFields = [], refs = [], eventMedia = false, cascade }) {
  const populateDoc = (query) => {
    for (const f of fileFields) query = query.populate(f, FILE_SELECT);
    if (eventMedia) query = query.populate('media.file', FILE_SELECT);
    return query;
  };
  const fileIdsOf = (doc) => [...fileFields.map((f) => doc[f]), ...(doc.media || []).map((m) => m.file)].filter(Boolean).map(String);

  async function checkRefs(userId, data) {
    await assertOwnsFiles(userId, [...fileFields.map((f) => data[f]), ...(data.media || []).map((m) => m.file)], ApiError);
    for (const { field, model } of refs) {
      if (data[field]) {
        const ok = await model.exists({ _id: data[field], userId });
        if (!ok) throw new ApiError(400, `Invalid ${field}`);
      }
    }
  }

  const list = asyncHandler(async (req, res) => {
    const q = { userId: req.user._id };
    if (typeof req.query.q === 'string' && req.query.q.trim() && search.length) {
      const rx = new RegExp(escapeRegex(req.query.q.trim().slice(0, 80)), 'i');
      q.$or = search.map((f) => ({ [f]: rx }));
    }
    for (const f of filters) if (typeof req.query[f] === 'string' && req.query[f] && req.query[f] !== 'all') q[f] = req.query[f];
    const year = Number(req.query.year);
    if (year) q[dateField] = { $gte: new Date(Date.UTC(year, 0, 1)), $lt: new Date(Date.UTC(year + 1, 0, 1)) };
    const dir = req.query.sort === 'oldest' ? 1 : -1;
    const items = await populateDoc(Model.find(q).sort({ [dateField]: dir, _id: dir })).lean();
    res.json({ items });
  });

  const create = asyncHandler(async (req, res) => {
    const { baseUpdatedAt, ...data } = schema.parse(req.body);
    const userId = req.user._id;
    if (data.clientOpId) {
      const existing = await populateDoc(Model.findOne({ userId, clientOpId: data.clientOpId })).lean();
      if (existing) return res.status(200).json({ item: existing, duplicate: true });
    }
    await checkRefs(userId, data);
    const doc = await Model.create({ ...data, userId });
    await logActivity(userId, 'created', type, doc);
    res.status(201).json({ item: await populateDoc(Model.findById(doc._id)).lean() });
  });

  const getOne = asyncHandler(async (req, res) => {
    const item = await populateDoc(Model.findOne({ _id: req.params.id, userId: req.user._id })).lean();
    if (!item) throw new ApiError(404, 'Not found');
    res.json({ item });
  });

  const update = asyncHandler(async (req, res) => {
    const { baseUpdatedAt, clientOpId, ...data } = schema.partial().parse(req.body);
    const userId = req.user._id;
    const doc = await Model.findOne({ _id: req.params.id, userId });
    if (!doc) throw new ApiError(404, 'Not found');
    // Basic conflict detection: the client sends the updatedAt it last saw.
    if (baseUpdatedAt && doc.updatedAt.getTime() > new Date(baseUpdatedAt).getTime() + 1) {
      const current = await populateDoc(Model.findById(doc._id)).lean();
      throw new ApiError(409, 'This record was changed elsewhere since you opened it', { code: 'CONFLICT', current });
    }
    await checkRefs(userId, data);
    const before = fileIdsOf(doc);
    doc.set(data);
    await doc.save();
    const after = fileIdsOf(doc);
    await releaseFiles(userId, before.filter((id) => !after.includes(id)));
    await logActivity(userId, 'updated', type, doc);
    res.json({ item: await populateDoc(Model.findById(doc._id)).lean() });
  });

  const remove = asyncHandler(async (req, res) => {
    const userId = req.user._id;
    const doc = await Model.findOne({ _id: req.params.id, userId });
    if (!doc) throw new ApiError(404, 'Not found');
    if (cascade) await cascade(doc, userId);
    await releaseFiles(userId, fileIdsOf(doc));
    await doc.deleteOne();
    await logActivity(userId, 'deleted', type, doc);
    res.json({ ok: true });
  });

  return { list, create, getOne, update, remove };
}
