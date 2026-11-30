import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { requireAuth } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';
import * as auth from '../controllers/auth.js';
import * as dash from '../controllers/dashboard.js';
import * as files from '../controllers/files.js';
import * as kids from '../controllers/children.js';
import * as share from '../controllers/share.js';
import * as R from '../controllers/resources.js';
import { saveResumeExtraction } from '../controllers/extract.js';

const router = Router();
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false, message: { message: 'Too many attempts, try again later' } });
const otpLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false, message: { message: 'Too many code requests, try again later' } });
const sharedLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 120, standardHeaders: true, legacyHeaders: false });

router.get('/health', (_req, res) => res.json({ ok: true }));

// Auth
router.post('/auth/register', authLimiter, otpLimiter, auth.register);
router.post('/auth/verify-otp', authLimiter, auth.verifyOtp);
router.post('/auth/resend-otp', otpLimiter, auth.resendOtp);
router.post('/auth/login', authLimiter, auth.login);
router.post('/auth/logout', auth.logout);
router.post('/auth/forgot-password', otpLimiter, auth.forgotPassword);
router.post('/auth/reset-password', authLimiter, auth.resetPassword);
router.get('/auth/me', requireAuth, auth.me);
router.put('/auth/me', requireAuth, auth.updateMe);
router.delete('/auth/account', requireAuth, auth.deleteAccount);

// Public read-only shared project (token validated on the backend)
router.get('/shared/:token', sharedLimiter, share.viewShared);
router.get('/shared/:token/files/:fileId', sharedLimiter, share.sharedFile);

// Everything below requires a verified, authenticated user
router.use(requireAuth);

router.get('/dashboard/stats', dash.stats);
router.get('/dashboard/recent-activity', dash.recentActivity);
router.get('/dashboard/timeline-preview', dash.timelinePreview);
router.get('/dashboard/storage', dash.storage);
router.get('/timeline', dash.timeline);

router.post('/files', upload.single('file'), files.uploadFile);
router.get('/files/:id', files.getFile);
router.delete('/files/:id', files.deleteFile);

function mount(path, c) {
  router.get(`/${path}`, c.list);
  router.post(`/${path}`, c.create);
  router.get(`/${path}/:id`, c.getOne);
  router.put(`/${path}/:id`, c.update);
  router.delete(`/${path}/:id`, c.remove);
}
mount('certificates', R.certificates);
mount('resumes', R.resumes);
mount('internships', R.internships);
mount('projects', R.projects);
mount('events', R.events);
mount('links', R.links);

router.post('/resumes/:id/extract', saveResumeExtraction);

router.get('/internships/:id/documents', kids.listDocs);
router.post('/internships/:id/documents', kids.addDoc);
router.put('/internships/:id/documents/:documentId', kids.updateDoc);
router.delete('/internships/:id/documents/:documentId', kids.deleteDoc);

router.get('/projects/:id/media', kids.listMedia);
router.post('/projects/:id/media', kids.addMedia);
router.delete('/projects/:id/media/:mediaId', kids.deleteMedia);

router.get('/projects/:id/share', share.shareStatus);
router.post('/projects/:id/share', share.createShare);
router.delete('/projects/:id/share', share.revokeShare);

export default router;
