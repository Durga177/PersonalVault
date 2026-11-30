import { Activity } from '../models/Activity.js';

export const logActivity = (userId, action, entityType, doc, title) =>
  Activity.create({ userId, action, entityType, entityId: doc?._id, title: title || doc?.title || doc?.company || doc?.displayName || '' }).catch(() => {});
