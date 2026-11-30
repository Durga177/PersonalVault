import { api, ApiError } from '../services/api.js';
import { db } from './db.js';

/** GET that falls back to the last cached response when the network is unavailable. */
export async function cachedGet(path) {
  try {
    const data = await api.get(path);
    db.cache.put({ key: path, data, at: Date.now() }).catch(() => {}); // storage can be full/unavailable
    return data;
  } catch (e) {
    if (e instanceof ApiError && e.offline) {
      const hit = await db.cache.get(path).catch(() => null);
      if (hit) return { ...hit.data, _fromCache: true, _cachedAt: hit.at };
    }
    throw e;
  }
}
