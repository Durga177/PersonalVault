import { useQuery } from '@tanstack/react-query';
import { useLiveQuery } from 'dexie-react-hooks';
import { cachedGet } from '../offline/cachedGet.js';
import { db } from '../offline/db.js';

export function useApi(path, options = {}) {
  return useQuery({ queryKey: ['api', path], queryFn: () => cachedGet(path), ...options });
}

export const qs = (params) => {
  const u = new URLSearchParams();
  Object.entries(params || {}).forEach(([k, v]) => v && v !== 'all' && u.set(k, v));
  const s = u.toString();
  return s ? `?${s}` : '';
};

/** Records of a resource plus any still-queued (not yet synced) creations, flagged _pending. */
export function useResourceList(resource, params) {
  const q = useApi(`/${resource}${qs(params)}`);
  const queued = useLiveQuery(() => db.outbox.where('resource').equals(resource).toArray(), [resource], []);
  const pending = (queued || []).map((o) => ({ _id: o.opId, _pending: o.status, _error: o.error, ...o.payload, file: o.files?.file ? { originalName: o.files.file.name, mime: o.files.file.type, size: o.files.file.blob.size } : null }));
  return { ...q, items: [...pending, ...(q.data?.items || [])], fromCache: !!q.data?._fromCache };
}

export function useOutboxStats() {
  return useLiveQuery(async () => {
    const all = await db.outbox.toArray();
    return { pending: all.filter((o) => o.status === 'pending').length, failed: all.filter((o) => o.status === 'failed').length, all };
  }, [], { pending: 0, failed: 0, all: [] });
}
