const BASE = (import.meta.env.VITE_API_BASE || 'https://personalvault-owgd.onrender.com') + '/api';

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.status = status;
    this.data = data || {};
    this.offline = status === 0;
  }
}

async function request(path, { method = 'GET', body, headers = {}, form } = {}) {
  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      credentials: 'include',
      headers: form ? headers : { ...(body ? { 'Content-Type': 'application/json' } : {}), ...headers },
      body: form || (body ? JSON.stringify(body) : undefined),
    });
  } catch {
    throw new ApiError('You appear to be offline', 0); // status 0 = network failure
  }
  const ct = res.headers.get('content-type') || '';
  const data = ct.includes('application/json') ? await res.json().catch(() => ({})) : {};
  if (!res.ok) {
    const detail = data.errors?.map((e) => `${e.path}: ${e.message}`).join('; ');
    throw new ApiError(detail ? `${data.message} (${detail})` : data.message || `Request failed (${res.status})`, res.status, data);
  }
  return data;
}

export const api = {
  get: (p, opts) => request(p, opts),
  post: (p, body, opts) => request(p, { method: 'POST', body, ...opts }),
  put: (p, body) => request(p, { method: 'PUT', body }),
  del: (p, body) => request(p, { method: 'DELETE', body }),
  /** Upload one file. `allow` = doc | image | pdf | media | any. clientOpId makes retries idempotent. */
  async upload(file, { allow = 'doc', clientOpId } = {}) {
    const form = new FormData();
    form.append('allow', allow);
    if (clientOpId) form.append('clientOpId', clientOpId);
    form.append('file', file, file.name || 'file');
    const { file: meta } = await request('/files', { method: 'POST', form });
    return meta;
  },
  fileUrl: (id, download = false) => `${BASE}/files/${id}${download ? '?download=1' : ''}`,
  sharedFileUrl: (token, id) => `${BASE}/shared/${token}/files/${id}`,
  async fileBlob(id) {
    let res;
    try {
      res = await fetch(`${BASE}/files/${id}`, { credentials: 'include' });
    } catch {
      throw new ApiError('You appear to be offline', 0);
    }
    if (!res.ok) throw new ApiError('Could not load file', res.status);
    return res.blob();
  },
};
