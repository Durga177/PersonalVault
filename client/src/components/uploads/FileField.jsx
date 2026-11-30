import { useRef, useState } from 'react';
import { UploadCloud, FileText, X } from 'lucide-react';
import { fmtBytes } from '../../utils/format.js';

export const TYPES = {
  doc: { accept: 'image/jpeg,image/png,application/pdf', text: 'JPG, PNG or PDF', mimes: ['image/jpeg', 'image/png', 'application/pdf'], mb: 25 },
  pdf: { accept: 'application/pdf', text: 'PDF', mimes: ['application/pdf'], mb: 25 },
  image: { accept: 'image/jpeg,image/png', text: 'JPG or PNG', mimes: ['image/jpeg', 'image/png'], mb: 25 },
  media: { accept: 'image/jpeg,image/png,video/mp4,video/webm', text: 'JPG, PNG, MP4 or WebM (video up to 100 MB)', mimes: ['image/jpeg', 'image/png', 'video/mp4', 'video/webm'], mb: 100 },
};

/** Simple, obvious upload control with the supported types and size limit shown next to it. */
export default function FileField({ label, kind = 'doc', value, existing, onChange, required }) {
  const cfg = TYPES[kind] || TYPES.doc;
  const input = useRef();
  const [err, setErr] = useState('');
  const pick = (file) => {
    setErr('');
    if (!file) return;
    if (!cfg.mimes.includes(file.type)) return setErr(`Unsupported type. Allowed: ${cfg.text}`);
    if (file.size > cfg.mb * 1048576) return setErr(`File too large (max ${cfg.mb} MB)`);
    onChange(file);
  };
  const shown = value || existing;
  return (
    <div>
      {label && <label className="label">{label}{required && ' *'}</label>}
      <div onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files?.[0]); }}
        className="border border-dashed border-slate-300 rounded-lg bg-slate-50/60 px-4 py-3 flex items-center gap-3">
        {shown ? <FileText className="h-5 w-5 text-accent shrink-0" /> : <UploadCloud className="h-5 w-5 text-muted shrink-0" />}
        <div className="flex-1 min-w-0 text-sm">
          {shown ? (<><p className="truncate font-medium">{value ? value.name : existing.originalName}</p><p className="text-xs text-muted">{fmtBytes(value ? value.size : existing.size)}{value ? ' · uploads on save' : ' · current file'}</p></>)
            : (<p className="text-muted">Drop a file here or browse</p>)}
          <p className="text-xs text-muted">{cfg.text} · max {cfg.mb} MB</p>
        </div>
        {value && <button type="button" className="btn-icon" aria-label="Remove selected file" onClick={() => onChange(null)}><X className="h-4 w-4" /></button>}
        <button type="button" className="btn-ghost" onClick={() => input.current.click()}>{shown ? 'Replace' : 'Browse'}</button>
        <input ref={input} type="file" hidden accept={cfg.accept} onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ''; }} />
      </div>
      {err && <p className="text-xs text-red-600 mt-1" role="alert">{err}</p>}
    </div>
  );
}
