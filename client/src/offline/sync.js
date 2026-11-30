import { api, ApiError } from '../services/api.js';
import { db } from './db.js';

let running = false;

/** Queue a create operation. Files stay in IndexedDB until the server confirms the sync. */
export async function enqueue({ resource, payload, files = {}, label }) {
  const opId = crypto.randomUUID();
  await db.outbox.put({ opId, resource, payload, files, label, status: 'pending', attempts: 0, createdAt: Date.now() });
  return opId;
}

const isRetryable = (e) => e instanceof ApiError && (e.offline || e.status >= 500 || e.status === 429);

/** Process the queue in order. Safe to call repeatedly (idempotent via clientOpId on the server). */
export async function processOutbox(queryClient) {
  if (running || !navigator.onLine) return;
  running = true;
  try {
    const items = await db.outbox.where('status').equals('pending').sortBy('createdAt');
    for (const item of items) {
      try {
        const payload = { ...item.payload, clientOpId: item.opId };
        for (const [field, f] of Object.entries(item.files || {})) {
          const file = new File([f.blob], f.name, { type: f.type });
          const meta = await api.upload(file, { allow: f.allow || 'doc', clientOpId: `${item.opId}:${field}` });
          payload[field] = meta._id;
        }
        await api.post(`/${item.resource}`, payload);
        await db.outbox.delete(item.opId); // only now is it safe to drop the local copy
        queryClient?.invalidateQueries();
      } catch (e) {
        if (isRetryable(e)) {
          await db.outbox.update(item.opId, { attempts: (item.attempts || 0) + 1 });
          break; // connectivity/server issue: stop and try again later
        }
        await db.outbox.update(item.opId, { status: 'failed', error: e.message });
      }
    }
  } finally {
    running = false;
  }
}

export const retryFailed = async (queryClient) => {
  await db.outbox.where('status').equals('failed').modify({ status: 'pending', error: null });
  return processOutbox(queryClient);
};
export const discardOp = (opId) => db.outbox.delete(opId);

export function startSyncEngine(queryClient) {
  const run = () => processOutbox(queryClient);
  window.addEventListener('online', run);
  const timer = setInterval(run, 30000);
  run();
  return () => {
    window.removeEventListener('online', run);
    clearInterval(timer);
  };
}
