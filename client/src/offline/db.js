import Dexie from 'dexie';

// IndexedDB schema:
//  cache       - last successful GET responses (key = request path)  -> offline reading
//  outbox      - queued create operations (+ file blobs) awaiting sync -> offline writing
//  offlineFiles- documents the user explicitly saved for offline viewing
export const db = new Dexie('personalvault');
db.version(1).stores({
  cache: 'key, at',
  outbox: 'opId, resource, status, createdAt',
  offlineFiles: 'fileId',
});

export async function clearOfflineData() {
  await Promise.all([db.cache.clear(), db.offlineFiles.clear()]);
}
