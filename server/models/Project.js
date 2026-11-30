import mongoose from 'mongoose';
import { owner, clientOpId, withOpIndex } from './_common.js';

const schema = new mongoose.Schema(
  {
    userId: owner,
    title: { type: String, required: true, trim: true, maxlength: 200 },
    shortDescription: { type: String, maxlength: 300 },
    description: { type: String, maxlength: 6000 },
    problemStatement: { type: String, maxlength: 4000 },
    objective: { type: String, maxlength: 4000 },
    category: { type: String, enum: ['academic', 'personal', 'hackathon', 'internship', 'other'], default: 'personal', index: true },
    technologies: [{ type: String, trim: true }],
    contribution: { type: String, maxlength: 4000 },
    startDate: { type: Date },
    endDate: { type: Date },
    githubUrl: { type: String, maxlength: 500 },
    liveUrl: { type: String, maxlength: 500 },
    documentationUrl: { type: String, maxlength: 500 },
    clientOpId,
  },
  { timestamps: true }
);
export const Project = mongoose.model('Project', withOpIndex(schema));
