import mongoose from 'mongoose';
import { owner, fileRef } from './_common.js';

const schema = new mongoose.Schema(
  {
    userId: owner,
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    mediaType: { type: String, enum: ['image', 'video', 'report', 'presentation'], required: true },
    file: { ...fileRef, required: true },
    caption: { type: String, maxlength: 300 },
  },
  { timestamps: true }
);
export const ProjectMedia = mongoose.model('ProjectMedia', schema);
