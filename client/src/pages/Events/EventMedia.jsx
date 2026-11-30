import { useRef, useState } from 'react';
import { Images, Trash2, Eye, Upload } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { Modal, Spinner } from '../../components/common/ui.jsx';
import FileViewer from '../../components/document-viewer/FileViewer.jsx';
import { api } from '../../services/api.js';
import { useToast } from '../../context/ToastContext.jsx';
import { cap } from '../../utils/format.js';

const TYPES = ['brochure', 'poster', 'photo', 'participation', 'supporting'];

export default function EventMedia({ item }) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState(null);
  const [type, setType] = useState('photo');
  const [busy, setBusy] = useState(false);
  const input = useRef();
  const toast = useToast();
  const qc = useQueryClient();
  const media = item.media || [];

  const persist = async (next) => {
    await api.put(`/events/${item._id}`, { media: next.map((m) => ({ file: m.file._id || m.file, mediaType: m.mediaType })) });
    await qc.invalidateQueries();
  };
  const add = async (file) => {
    if (!file) return;
    if (!navigator.onLine) return toast('Uploading event media needs an internet connection.', 'error');
    setBusy(true);
    try {
      const meta = await api.upload(file, { allow: 'doc' });
      await persist([...media, { file: meta, mediaType: type }]);
      toast('Added to event');
    } catch (e) { toast(e.message, 'error'); } finally { setBusy(false); }
  };
  const remove = async (m) => {
    if (!window.confirm('Remove this file from the event?')) return;
    setBusy(true);
    try { await persist(media.filter((x) => x.file._id !== m.file._id)); } catch (e) { toast(e.message, 'error'); } finally { setBusy(false); }
  };

  return (
    <>
      <button className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-accent-dark hover:underline" onClick={() => setOpen(true)}><Images className="h-3.5 w-3.5" />Media ({media.length})</button>
      {open && (
        <Modal title={`${item.title} — media`} onClose={() => setOpen(false)} wide>
          <div className="flex flex-wrap items-center gap-2 mb-4">
            <select className="input w-44" value={type} onChange={(e) => setType(e.target.value)} aria-label="Media type">{TYPES.map((t) => <option key={t} value={t}>{cap(t)}</option>)}</select>
            <button className="btn-primary" disabled={busy} onClick={() => input.current.click()}>{busy ? <Spinner className="h-4 w-4 text-white" /> : <Upload className="h-4 w-4" />}Upload file</button>
            <input ref={input} hidden type="file" accept="image/jpeg,image/png,application/pdf" onChange={(e) => { add(e.target.files?.[0]); e.target.value = ''; }} />
            <span className="text-xs text-muted">JPG, PNG or PDF · max 25 MB. Brochures and posters are event media — they are not counted as certificates.</span>
          </div>
          {!media.length ? <p className="text-sm text-muted py-6 text-center">No media yet.</p> : (
            <ul className="divide-y divide-line">
              {media.map((m) => (
                <li key={m.file._id} className="flex items-center gap-3 py-2.5 text-sm">
                  <span className="badge">{cap(m.mediaType)}</span><span className="flex-1 truncate">{m.file.originalName}</span>
                  <button className="btn-icon" aria-label="Preview" onClick={() => setView(m.file)}><Eye className="h-4 w-4" /></button>
                  <button className="btn-icon hover:!text-red-600" aria-label="Remove" onClick={() => remove(m)}><Trash2 className="h-4 w-4" /></button>
                </li>
              ))}
            </ul>
          )}
          {view && <FileViewer file={view} onClose={() => setView(null)} />}
        </Modal>
      )}
    </>
  );
}
