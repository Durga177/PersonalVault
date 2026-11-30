// Internship documents and project media (child collections of a parent record).
import { InternshipDocument } from '../models/InternshipDocument.js';
import { Internship } from '../models/Internship.js';
import { ProjectMedia } from '../models/ProjectMedia.js';
import { Project } from '../models/Project.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { docSchema, mediaSchema } from '../validators/index.js';
import { assertOwnsFiles, releaseFiles } from '../services/files.js';
import { logActivity } from '../services/activity.js';

const FILE_SELECT = 'originalName mime size kind';

async function parentOr404(Model, id, userId) {
  const p = await Model.findOne({ _id: id, userId });
  if (!p) throw new ApiError(404, 'Not found');
  return p;
}

export const listDocs = asyncHandler(async (req, res) => {
  await parentOr404(Internship, req.params.id, req.user._id);
  const items = await InternshipDocument.find({ internshipId: req.params.id, userId: req.user._id }).populate('file', FILE_SELECT).sort({ createdAt: -1 }).lean();
  res.json({ items });
});

export const addDoc = asyncHandler(async (req, res) => {
  const parent = await parentOr404(Internship, req.params.id, req.user._id);
  const data = docSchema.parse(req.body);
  await assertOwnsFiles(req.user._id, [data.file], ApiError);
  const doc = await InternshipDocument.create({ ...data, userId: req.user._id, internshipId: parent._id });
  await logActivity(req.user._id, 'created', 'internship document', doc, `${parent.company}: ${data.documentType}`);
  res.status(201).json({ item: await InternshipDocument.findById(doc._id).populate('file', FILE_SELECT).lean() });
});

export const updateDoc = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const doc = await InternshipDocument.findOne({ _id: req.params.documentId, internshipId: req.params.id, userId });
  if (!doc) throw new ApiError(404, 'Not found');
  const data = docSchema.partial().parse(req.body);
  if (data.file) await assertOwnsFiles(userId, [data.file], ApiError);
  const old = String(doc.file);
  doc.set(data);
  await doc.save();
  if (data.file && String(data.file) !== old) await releaseFiles(userId, [old]); // replace
  res.json({ item: await InternshipDocument.findById(doc._id).populate('file', FILE_SELECT).lean() });
});

export const deleteDoc = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const doc = await InternshipDocument.findOne({ _id: req.params.documentId, internshipId: req.params.id, userId });
  if (!doc) throw new ApiError(404, 'Not found');
  await releaseFiles(userId, [doc.file]);
  await doc.deleteOne();
  res.json({ ok: true });
});

export const listMedia = asyncHandler(async (req, res) => {
  await parentOr404(Project, req.params.id, req.user._id);
  const items = await ProjectMedia.find({ projectId: req.params.id, userId: req.user._id }).populate('file', FILE_SELECT).sort({ createdAt: -1 }).lean();
  res.json({ items });
});

export const addMedia = asyncHandler(async (req, res) => {
  const parent = await parentOr404(Project, req.params.id, req.user._id);
  const data = mediaSchema.parse(req.body);
  await assertOwnsFiles(req.user._id, [data.file], ApiError);
  const doc = await ProjectMedia.create({ ...data, userId: req.user._id, projectId: parent._id });
  await logActivity(req.user._id, 'created', 'project media', doc, `${parent.title}: ${data.mediaType}`);
  res.status(201).json({ item: await ProjectMedia.findById(doc._id).populate('file', FILE_SELECT).lean() });
});

export const deleteMedia = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const doc = await ProjectMedia.findOne({ _id: req.params.mediaId, projectId: req.params.id, userId });
  if (!doc) throw new ApiError(404, 'Not found');
  await releaseFiles(userId, [doc.file]);
  await doc.deleteOne();
  res.json({ ok: true });
});
