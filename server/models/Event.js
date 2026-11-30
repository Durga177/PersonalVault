import mongoose from 'mongoose';
import { owner, clientOpId, withOpIndex } from './_common.js';

const schema = new mongoose.Schema(
  {
    userId: owner,
    title: { type: String, required: true, trim: true, maxlength: 200 },
    organization: { type: String, required: true, trim: true, maxlength: 200 },
    date: { type: Date, required: true, index: true },
    category: {
      type: String,
      enum: ['symposium', 'technical-fest', 'hackathon', 'workshop', 'conference', 'club', 'volunteering', 'competition', 'other'],
      default: 'other',
    },
    role: { type: String, maxlength: 200 },
    responsibilities: { type: String, maxlength: 4000 },
    description: { type: String, maxlength: 4000 },
    experienceNotes: { type: String, maxlength: 6000 },
    website: { type: String, maxlength: 500 },
    media: [
      {
        file: { type: mongoose.Schema.Types.ObjectId, ref: 'File', required: true },
        mediaType: { type: String, enum: ['brochure', 'poster', 'photo', 'participation', 'supporting'], default: 'photo' },
      },
    ],
    clientOpId,
  },
  { timestamps: true }
);
export const Event = mongoose.model('Event', withOpIndex(schema));
