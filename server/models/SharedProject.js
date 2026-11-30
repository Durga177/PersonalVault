import mongoose from 'mongoose';
import { owner } from './_common.js';

export const SHARE_FIELDS = ['description', 'problemStatement', 'objective', 'technologies', 'contribution', 'links', 'media'];

const schema = new mongoose.Schema(
  {
    userId: owner,
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    shareTokenHash: { type: String, required: true, unique: true },
    allowedFields: [{ type: String, enum: SHARE_FIELDS }],
    expiresAt: { type: Date, default: null },
    passwordHash: { type: String, default: null },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);
export const SharedProject = mongoose.model('SharedProject', schema);
