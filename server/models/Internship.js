import mongoose from 'mongoose';
import { owner, clientOpId, withOpIndex } from './_common.js';

const schema = new mongoose.Schema(
  {
    userId: owner,
    company: { type: String, required: true, trim: true, maxlength: 200 },
    companyWebsite: { type: String, maxlength: 500 },
    role: { type: String, required: true, trim: true, maxlength: 200 },
    department: { type: String, maxlength: 200 },
    startDate: { type: Date, required: true, index: true },
    endDate: { type: Date },
    status: { type: String, enum: ['upcoming', 'ongoing', 'completed'], default: 'completed' },
    workMode: { type: String, enum: ['remote', 'hybrid', 'on-site'], default: 'on-site' },
    location: { type: String, maxlength: 200 },
    description: { type: String, maxlength: 4000 },
    responsibilities: { type: String, maxlength: 4000 },
    technologies: [{ type: String, trim: true }],
    experienceNotes: { type: String, maxlength: 6000 },
    clientOpId,
  },
  { timestamps: true }
);
export const Internship = mongoose.model('Internship', withOpIndex(schema));
