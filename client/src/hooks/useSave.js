import { useQueryClient } from '@tanstack/react-query';
import { api, ApiError } from '../services/api.js';
import { enqueue, processOutbox } from '../offline/sync.js';

const FILE_ALLOW = { certificates: 'doc', resumes: 'pdf', internships: 'doc', projects: 'doc', events: 'doc', links: 'doc' };

/**
 * Create/update a record (optionally with one file per file-field).
 *  - Online: uploads files then saves the record.
 *  - Offline (create only): queues the record + file blobs in IndexedDB; the sync engine uploads later.
 * Returns { queued: boolean, item }.
 */
export function useSave(resource) {
  const qc = useQueryClient();

  return async function save({ id, values, files = {}, baseUpdatedAt }) {
    const payload = { ...values };
    const allow = FILE_ALLOW[resource] || 'doc';
    const fileEntries = Object.entries(files).filter(([, f]) => f instanceof Blob);

    // ----- UPDATE (requires connection) -----
    if (id) {
      if (!navigator.onLine) throw new ApiError('Editing requires an internet connection (offline support covers creating new records).', 0);
      for (const [field, f] of fileEntries) payload[field] = (await api.upload(f, { allow })) ._id;
      try {
        const { item } = await api.put(`/${resource}/${id}`, { ...payload, baseUpdatedAt });
        qc.invalidateQueries();
        return { queued: false, item };
      } catch (e) {
        if (e.status === 409 && window.confirm('This record was changed elsewhere since you opened it. Overwrite those changes with yours?')) {
          const { item } = await api.put(`/${resource}/${id}`, payload);
          qc.invalidateQueries();
          return { queued: false, item };
        }
        throw e;
      }
    }

    // ----- CREATE -----
    const queue = async () => {
      const f = {};
      fileEntries.forEach(([field, blob]) => { f[field] = { blob, name: blob.name || 'file', type: blob.type, allow }; });
      await enqueue({ resource, payload, files: f });
      qc.invalidateQueries({ queryKey: ['api'] });
      return { queued: true };
    };
    if (!navigator.onLine) return queue();
    const opId = crypto.randomUUID();
    try {
      for (const [field, f] of fileEntries) payload[field] = (await api.upload(f, { allow, clientOpId: `${opId}:${field}` }))._id;
      const { item } = await api.post(`/${resource}`, { ...payload, clientOpId: opId });
      qc.invalidateQueries();
      return { queued: false, item };
    } catch (e) {
      if (e instanceof ApiError && e.offline) return queue(); // connection dropped mid-request
      throw e;
    }
  };
}

export async function flushQueue(qc) {
  return processOutbox(qc);
}
