import { useEffect, useState } from 'react';
import { AlertTriangle, ScanText } from 'lucide-react';
import { Modal, Spinner } from './ui.jsx';
import { api } from '../../services/api.js';
import { db } from '../../offline/db.js';
import { extractText } from '../../utils/extract.js';

const toDisplay = (f, v) => (f.type === 'list' ? (v || []).join(', ') : v || '');
const fromDisplay = (f, v) => (f.type === 'list' ? v.split(',').map((s) => s.trim()).filter(Boolean) : v);

/**
 * Reusable "extract -> review -> approve" flow. Extraction never changes anything by itself:
 * the user edits the values, ticks which ones to apply, and only then onSave runs.
 */
export default function ExtractModal({ file, title, parse, fields, onSave, onClose, saveLabel = 'Save reviewed details', applyHint }) {
  const [status, setStatus] = useState('Preparing…');
  const [phase, setPhase] = useState('working'); // working | review | error
  const [error, setError] = useState('');
  const [meta, setMeta] = useState({});
  const [vals, setVals] = useState({});
  const [apply, setApply] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const local = await db.offlineFiles.get(file._id).catch(() => null);
        const blob = local?.blob || (await api.fileBlob(file._id));
        const { text, method, truncated } = await extractText(blob, file.mime || blob.type, (s) => alive && setStatus(s));
        if (!alive) return;
        const parsed = parse(text);
        setVals(Object.fromEntries(fields.map((f) => [f.name, toDisplay(f, parsed[f.name])])));
        setMeta({ method, truncated, chars: text.trim().length });
        setPhase('review');
      } catch (e) {
        if (alive) { setError(e.offline ? 'This file is not available offline. Open it once while online and choose “Save for offline”, or reconnect.' : e.message || 'Extraction failed'); setPhase('error'); }
      }
    })();
    return () => { alive = false; };
  }, [file._id]); // eslint-disable-line

  const emptyCount = fields.filter((f) => !vals[f.name]).length;
  const submit = async () => {
    setSaving(true);
    try {
      const values = Object.fromEntries(fields.map((f) => [f.name, fromDisplay(f, vals[f.name] || '')]));
      await onSave(values, Object.keys(apply).filter((k) => apply[k]));
      onClose();
    } catch (e) { setError(e.message); setPhase('review'); } finally { setSaving(false); }
  };

  return (
    <Modal wide title={title} onClose={onClose} footer={phase === 'review' && <><button className="btn-ghost" onClick={onClose}>Discard</button><button className="btn-primary" disabled={saving} onClick={submit}>{saving && <Spinner className="h-4 w-4 text-white" />}{saveLabel}</button></>}>
      {phase === 'working' && <div className="py-12 flex flex-col items-center gap-3 text-sm text-muted"><Spinner className="h-7 w-7" />{status}<p className="text-xs">OCR runs in your browser. The first scan downloads language data.</p></div>}
      {phase === 'error' && <p className="text-sm text-red-600 py-6">{error}</p>}
      {phase === 'review' && (
        <div className="space-y-4">
          <div className="flex items-start gap-2 text-xs rounded-lg bg-slate-50 border border-line p-3 text-slate-600">
            <ScanText className="h-4 w-4 shrink-0 mt-0.5 text-accent" />
            <p>Extracted with {meta.method === 'ocr' ? 'OCR (Tesseract.js)' : 'PDF text extraction (PDF.js)'}. Check every value — nothing is saved or applied until you confirm. {applyHint}{meta.truncated && ' Only the first pages were scanned.'}</p>
          </div>
          {meta.chars < 30 && <p className="flex items-center gap-2 text-sm text-amber-700"><AlertTriangle className="h-4 w-4" />Very little text was found. The scan may be low quality — please fill in values manually.</p>}
          {emptyCount > 0 && meta.chars >= 30 && <p className="flex items-center gap-2 text-sm text-amber-700"><AlertTriangle className="h-4 w-4" />Incomplete extraction: {emptyCount} of {fields.length} fields could not be identified and were left blank.</p>}
          {error && <p className="text-sm text-red-600">{error}</p>}
          <div className="grid sm:grid-cols-2 gap-4">
            {fields.map((f) => (
              <div key={f.name} className={f.type === 'textarea' || f.type === 'list' ? 'sm:col-span-2' : ''}>
                <div className="flex items-center justify-between">
                  <label className="label">{f.label}{!vals[f.name] && <span className="ml-1 text-amber-600">(not found)</span>}</label>
                  {f.apply && <label className="text-xs text-muted flex items-center gap-1"><input type="checkbox" className="accent-[#356AE6]" checked={!!apply[f.name]} onChange={(e) => setApply((s) => ({ ...s, [f.name]: e.target.checked }))} />{f.applyLabel || 'Apply'}</label>}
                </div>
                {f.type === 'textarea' ? <textarea rows={3} className="input" value={vals[f.name] || ''} onChange={(e) => setVals((s) => ({ ...s, [f.name]: e.target.value }))} />
                  : <input type={f.type === 'date' ? 'date' : 'text'} className="input" value={vals[f.name] || ''} onChange={(e) => setVals((s) => ({ ...s, [f.name]: e.target.value }))} />}
                {f.type === 'list' && <p className="text-xs text-muted mt-1">Comma separated</p>}
              </div>
            ))}
          </div>
        </div>
      )}
    </Modal>
  );
}
