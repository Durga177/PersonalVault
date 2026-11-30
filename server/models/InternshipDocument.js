import mongoose from 'mongoose';
import { owner, fileRef } from './_common.js';

export const DOC_TYPES = ['resume', 'offer', 'joining', 'recommendation', 'experience', 'completion', 'certificate', 'other'];

const schema = new mongoose.Schema(
  {
    userId: owner,
    internshipId: { type: mongoose.Schema.Types.ObjectId, ref: 'Internship', required: true, index: true },
    documentType: { type: String, enum: DOC_TYPES, required: true },
    file: { ...fileRef, required: true },
    extractedDetails: { type: Object, default: null },
  },
  { timestamps: true }
);
export const InternshipDocument = mongoose.model('InternshipDocument', schema);
