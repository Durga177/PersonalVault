import { useEffect, useState } from 'react';
import { Download, CloudOff, CheckCircle2, ExternalLink } from 'lucide-react';
import { Modal, Spinner } from '../common/ui.jsx';
import { api } from '../../services/api.js';
import { db } from '../../offline/db.js';
import { fmtBytes } from '../../utils/format.js';
import { useToast } from '../../context/ToastContext.jsx';

export const saveBlob = (blob, name) => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
};

/** Preview any stored file (image / PDF / video). Works offline for files saved for offline use. */
export default function FileViewer({ file, onClose }) {
  const toast = useToast();
  const [state, setState] = useState({ loading: true });
  const [offlineSaved, setOfflineSaved] = useState(false);

  useEffect(() => {
    let url;
    let alive = true;
    (async () => {
      try {
        const local = await db.offlineFiles.get(file._id).catch(() => null);
        setOfflineSaved(!!local);
        const blob = local?.blob || (await api.fileBlob(file._id));
        if (!alive) return;
        url = URL.createObjectURL(blob);
        setState({ blob, url });
      } catch (e) {
        if (alive) setState({ error: e.offline ? 'This file is not available offline. Open it once while online and choose “Save for offline”.' : e.message });
      }
    })();
    return () => { alive = false; if (url) URL.revokeObjectURL(url); };
  }, [file._id]);

  const toggleOffline = async () => {
    try {
      if (offlineSaved) { await db.offlineFiles.delete(file._id); setOfflineSaved(false); toast('Removed from offline storage', 'info'); }
      else { await db.offlineFiles.put({ fileId: file._id, blob: state.blob, name: file.originalName, mime: file.mime, savedAt: Date.now() }); setOfflineSaved(true); toast('Saved for offline viewing'); }
    } catch { toast('Browser storage is full or unavailable', 'error'); }
  };

  const mime = file.mime || state.blob?.type || '';
  return (
    <Modal wide title={file.originalName || 'Document'} onClose={onClose} footer={state.blob && <>
      <button className="btn-ghost" onClick={toggleOffline}>{offlineSaved ? <><CheckCircle2 className="h-4 w-4 text-emerald-600" />Available offline</> : <><CloudOff className="h-4 w-4" />Save for offline</>}</button>
      <a className="btn-ghost" href={state.url} target="_blank" rel="noreferrer"><ExternalLink className="h-4 w-4" />Open in tab</a>
      <button className="btn-primary" onClick={() => saveBlob(state.blob, file.originalName || 'file')}><Download className="h-4 w-4" />Download</button>
    </>}>
      <div className="bg-slate-100 rounded-lg min-h-[50vh] flex items-center justify-center overflow-hidden">
        {state.loading && <Spinner />}
        {state.error && <p className="text-sm text-slate-600 p-6 text-center">{state.error}</p>}
        {state.url && mime.startsWith('image/') && <img src={state.url} alt={file.originalName} className="max-h-[70vh] max-w-full object-contain" />}
        {state.url && mime === 'application/pdf' && <iframe title={file.originalName} src={state.url} className="w-full h-[70vh] bg-white" />}
        {state.url && mime.startsWith('video/') && <video src={state.url} controls className="max-h-[70vh] max-w-full" />}
      </div>
      <p className="text-xs text-muted mt-2">{mime} · {fmtBytes(file.size)}</p>
    </Modal>
  );
}
