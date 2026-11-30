import mongoose from 'mongoose';
import { owner, fileRef, clientOpId, withOpIndex } from './_common.js';

const schema = new mongoose.Schema(
  {
    userId: owner,
    displayName: { type: String, required: true, trim: true, maxlength: 200 },
    targetRole: { type: String, required: true, trim: true, maxlength: 200, index: true },
    targetCompany: { type: String, trim: true, maxlength: 200, default: '' },
    description: { type: String, maxlength: 2000 },
    relatedInternshipId: { type: mongoose.Schema.Types.ObjectId, ref: 'Internship', default: null },
    file: fileRef,
    extractedDetails: { type: Object, default: null }, // user-approved values only
    clientOpId,
  },
  { timestamps: true }
);
export const Resume = mongoose.model('Resume', withOpIndex(schema));
