import { z } from 'zod';

const isHttp = (v) => { try { return ['http:', 'https:'].includes(new URL(v).protocol); } catch { return false; } };

/** Build a Zod schema from a form-field config (client-side validation; the server re-validates). */
export function schemaFromFields(fields) {
  const shape = {};
  for (const f of fields) {
    if (f.type === 'file') continue;
    let s;
    if (f.type === 'checkbox') s = z.boolean().optional();
    else if (f.type === 'tags') s = z.string().optional();
    else if (f.type === 'url') s = z.string().trim().refine((v) => !v || isHttp(v), 'Enter a valid http(s) URL');
    else s = z.string().trim();
    if (f.required && f.type !== 'checkbox') s = z.string().trim().min(1, `${f.label} is required`).refine((v) => f.type !== 'url' || isHttp(v), 'Enter a valid http(s) URL');
    shape[f.name] = s.optional().or(z.literal(''));
    if (f.required && f.type !== 'checkbox') shape[f.name] = s;
  }
  return z.object(shape).passthrough();
}
