import { z } from 'zod';
import { Resume } from '../models/Resume.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

// Text extraction/OCR runs in the browser (PDF.js + Tesseract.js). This endpoint stores the
// details the user has REVIEWED AND APPROVED; nothing is applied to the profile automatically.
const body = z.object({
  details: z.record(z.string(), z.any()),
  applyToProfile: z.boolean().default(false),
  profile: z.object({ phone: z.string().max(40).optional(), college: z.string().max(200).optional(), degree: z.string().max(200).optional(), skills: z.array(z.string().max(60)).max(60).optional(), links: z.array(z.string().max(300)).max(20).optional() }).optional(),
});

export const saveResumeExtraction = asyncHandler(async (req, res) => {
  const { details, applyToProfile, profile } = body.parse(req.body);
  const resume = await Resume.findOne({ _id: req.params.id, userId: req.user._id });
  if (!resume) throw new ApiError(404, 'Not found');
  resume.extractedDetails = details;
  await resume.save();
  if (applyToProfile && profile) {
    await User.updateOne({ _id: req.user._id }, { $set: Object.fromEntries(Object.entries(profile).map(([k, v]) => [`profile.${k}`, v])) });
  }
  res.json({ ok: true });
});
