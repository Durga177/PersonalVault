import mongoose from 'mongoose';
import { owner, clientOpId, withOpIndex } from './_common.js';

export const LINK_CATEGORIES = ['linkedin', 'github', 'portfolio', 'website', 'figma', 'demo', 'hackathon', 'drive', 'youtube', 'event', 'learning', 'other'];

const schema = new mongoose.Schema(
  {
    userId: owner,
    title: { type: String, required: true, trim: true, maxlength: 200 },
    url: { type: String, required: true, maxlength: 1000 },
    category: { type: String, enum: LINK_CATEGORIES, default: 'other', index: true },
    description: { type: String, maxlength: 1000 },
    isPinned: { type: Boolean, default: false },
    clientOpId,
  },
  { timestamps: true }
);
export const Link = mongoose.model('Link', withOpIndex(schema));
