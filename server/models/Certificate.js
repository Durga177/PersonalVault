import mongoose from 'mongoose';
import { owner, fileRef, clientOpId, withOpIndex } from './_common.js';

const schema = new mongoose.Schema(
  {
    userId: owner,
    title: { type: String, required: true, trim: true, maxlength: 200 },
    category: { type: String, enum: ['event', 'achievement', 'course'], required: true, index: true },
    issuer: { type: String, required: true, trim: true, maxlength: 200 },
    issueDate: { type: Date, required: true, index: true },
    description: { type: String, maxlength: 2000 },
    credentialId: { type: String, maxlength: 200 },
    verificationUrl: { type: String, maxlength: 500 },
    relatedEventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', default: null },
    file: fileRef,
    clientOpId,
  },
  { timestamps: true }
);
schema.index({ userId: 1, title: 'text', issuer: 'text' });
export const Certificate = mongoose.model('Certificate', withOpIndex(schema));
