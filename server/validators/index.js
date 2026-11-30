import { z } from 'zod';

const safeUrl = z
  .string()
  .trim()
  .max(1000)
  .refine((v) => {
    try {
      return ['http:', 'https:'].includes(new URL(v).protocol);
    } catch {
      return false;
    }
  }, 'Must be a valid http(s) URL');
const optUrl = z.union([safeUrl, z.literal(''), z.null()]).optional();
const optStr = (n = 4000) => z.string().trim().max(n).optional().nullable();
const date = z.coerce.date();
const optDate = z.preprocess((v) => (v === '' || v === null ? undefined : v), z.coerce.date().optional());
const oid = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');
const optOid = z.preprocess((v) => (v === '' ? null : v), oid.nullable().optional());
const tags = z.array(z.string().trim().min(1).max(60)).max(40).optional();
const base = { clientOpId: z.string().max(80).optional(), baseUpdatedAt: z.string().optional() };

export const password = z.string().min(8, 'At least 8 characters').max(128).regex(/[A-Za-z]/, 'Include a letter').regex(/\d/, 'Include a number');

export const authSchemas = {
  register: z.object({ name: z.string().trim().min(2).max(100), email: z.string().trim().toLowerCase().email(), password, confirmPassword: z.string() }).refine((d) => d.password === d.confirmPassword, { message: 'Passwords do not match', path: ['confirmPassword'] }),
  verify: z.object({ email: z.string().trim().toLowerCase().email(), otp: z.string().regex(/^\d{6}$/, 'Enter the 6-digit code') }),
  email: z.object({ email: z.string().trim().toLowerCase().email() }),
  login: z.object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(1) }),
  reset: z.object({ email: z.string().trim().toLowerCase().email(), otp: z.string().regex(/^\d{6}$/), password }),
};

export const schemas = {
  certificates: z.object({
    ...base,
    title: z.string().trim().min(1).max(200),
    category: z.enum(['event', 'achievement', 'course']),
    issuer: z.string().trim().min(1).max(200),
    issueDate: date,
    description: optStr(2000),
    credentialId: optStr(200),
    verificationUrl: optUrl,
    relatedEventId: optOid,
    file: optOid,
  }),
  resumes: z.object({
    ...base,
    displayName: z.string().trim().min(1).max(200),
    targetRole: z.string().trim().min(1).max(200),
    targetCompany: optStr(200),
    description: optStr(2000),
    relatedInternshipId: optOid,
    file: optOid,
  }),
  internships: z.object({
    ...base,
    company: z.string().trim().min(1).max(200),
    companyWebsite: optUrl,
    role: z.string().trim().min(1).max(200),
    department: optStr(200),
    startDate: date,
    endDate: optDate,
    status: z.enum(['upcoming', 'ongoing', 'completed']).optional(),
    workMode: z.enum(['remote', 'hybrid', 'on-site']).optional(),
    location: optStr(200),
    description: optStr(),
    responsibilities: optStr(),
    technologies: tags,
    experienceNotes: optStr(6000),
  }),
  projects: z.object({
    ...base,
    title: z.string().trim().min(1).max(200),
    shortDescription: optStr(300),
    description: optStr(6000),
    problemStatement: optStr(),
    objective: optStr(),
    category: z.enum(['academic', 'personal', 'hackathon', 'internship', 'other']).optional(),
    technologies: tags,
    contribution: optStr(),
    startDate: optDate,
    endDate: optDate,
    githubUrl: optUrl,
    liveUrl: optUrl,
    documentationUrl: optUrl,
  }),
  events: z.object({
    ...base,
    title: z.string().trim().min(1).max(200),
    organization: z.string().trim().min(1).max(200),
    date,
    category: z.enum(['symposium', 'technical-fest', 'hackathon', 'workshop', 'conference', 'club', 'volunteering', 'competition', 'other']).optional(),
    role: optStr(200),
    responsibilities: optStr(),
    description: optStr(),
    experienceNotes: optStr(6000),
    website: optUrl,
    media: z.array(z.object({ file: oid, mediaType: z.enum(['brochure', 'poster', 'photo', 'participation', 'supporting']).optional() })).max(50).optional(),
  }),
  links: z.object({
    ...base,
    title: z.string().trim().min(1).max(200),
    url: safeUrl,
    category: z.string().max(40).optional(),
    description: optStr(1000),
    isPinned: z.boolean().optional(),
  }),
};

export const shareSchema = z.object({
  allowedFields: z.array(z.enum(['description', 'problemStatement', 'objective', 'technologies', 'contribution', 'links', 'media'])).default([]),
  expiresAt: z.preprocess((v) => (v === '' || v === null ? undefined : v), z.coerce.date().optional()),
  password: z.string().min(4).max(100).optional().or(z.literal('')),
});
export const docSchema = z.object({ documentType: z.enum(['resume', 'offer', 'joining', 'recommendation', 'experience', 'completion', 'certificate', 'other']), file: oid, extractedDetails: z.record(z.string(), z.any()).nullable().optional() });
export const mediaSchema = z.object({ mediaType: z.enum(['image', 'video', 'report', 'presentation']), file: oid, caption: optStr(300) });
