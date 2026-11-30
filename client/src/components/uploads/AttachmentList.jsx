import { useRef, useState } from 'react';
import { Upload, Eye, Download, Trash2, RefreshCw, ScanText } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { Spinner, EmptyState, ConfirmDialog } from '../common/ui.jsx';
import FileViewer from '../document-viewer/FileViewer.jsx';
import FileField, { TYPES } from './FileField.jsx';
import { api } from '../../services/api.js';
import { useToast } from '../../context/ToastContext.jsx';
import { fmtBytes, fmtDate } from '../../utils/format.js';

/**
 * Shared list for child files (internship documents / project media):
 * add (typed), preview, download, replace, delete, optional extract action.
 */
export default function AttachmentList({ basePath, items, typeKey, typeOptions, fileKind, emptyText, itemsLoading, extract, replaceable = false }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [type, setType] = useState(typeOptions[0].value);
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [view, setView] = useState(null);
  const [del, setDel] = useState(null);
  const replaceInput = useRef();
  const [replacing, setReplacing] = useState(null);
  const label = (v) => typeOptions.find((o) => o.value === v)?.label || v;
  const kindFor = typeKey === 'mediaType' ? (type === 'image' ? 'image' : type === 'video' ? 'media' : 'pdf') : fileKind;
  const allowFor = kindFor === 'media' ? 'media' : kindFor;
  const needOnline = () => { if (!navigator.onLine) { toast('Uploading and deleting files needs an internet connection.', 'error'); return true; } };

  const add = async () => {
    if (!file || needOnline()) return;
    setBusy(true);
    try {
      const meta = await api.upload(file, { allow: allowFor });
      await api.post(basePath, { [typeKey]: type, file: meta._id });
      await qc.invalidateQueries();
      setFile(null);
      toast('File added');
    } catch (e) { toast(e.message, 'error'); } finally { setBusy(false); }
  };
  const remove = async () => {
    if (needOnline()) return;
    setBusy(true);
    try { await api.del(`${basePath}/${del._id}`); await qc.invalidateQueries(); toast('Deleted'); setDel(null); } catch (e) { toast(e.message, 'error'); } finally { setBusy(false); }
  };
  const replace = async (f) => {
    if (!f || needOnline()) return;
    setBusy(true);
    try {
      const meta = await api.upload(f, { allow: 'doc' });
      await api.put(`${basePath}/${replacing._id}`, { file: meta._id });
      await qc.invalidateQueries();
      toast('File replaced');
    } catch (e) { toast(e.message, 'error'); } finally { setBusy(false); setReplacing(null); }
  };

  return (
    <div>
      <div className="card p-4 mb-4">
        <div className="grid sm:grid-cols-[200px_1fr_auto] gap-3 items-end">
          <div><label className="label">Type</label><select className="input" value={type} onChange={(e) => { setType(e.target.value); setFile(null); }}>{typeOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select></div>
          <FileField key={type} label="File" kind={kindFor} value={file} onChange={setFile} />
          <button className="btn-primary" disabled={!file || busy} onClick={add}>{busy ? <Spinner className="h-4 w-4 text-white" /> : <Upload className="h-4 w-4" />}Add</button>
        </div>
      </div>
      {itemsLoading ? <Spinner className="mx-auto" /> : !items.length ? <EmptyState title="Nothing attached yet" text={emptyText} /> : (
        <ul className="card divide-y divide-line">
          {items.map((d) => (
            <li key={d._id} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
              <span className="badge-accent">{label(d[typeKey])}</span>
              <div className="flex-1 min-w-[140px]"><p className="truncate font-medium">{d.file?.originalName}</p><p className="text-xs text-muted">{fmtBytes(d.file?.size)} · {fmtDate(d.createdAt)}{d.extractedDetails ? ' · reviewed' : ''}</p></div>
              {extract && d.file && /pdf|image/.test(d.file.mime) && extract.when(d) && <button className="btn-ghost !min-h-[34px] !py-1" onClick={() => extract.run(d)}><ScanText className="h-4 w-4" />Extract</button>}
              <button className="btn-icon" aria-label="Preview" onClick={() => setView(d.file)}><Eye className="h-4 w-4" /></button>
              <a className="btn-icon" aria-label="Download" href={api.fileUrl(d.file._id, true)}><Download className="h-4 w-4" /></a>
              {replaceable && <button className="btn-icon" aria-label="Replace file" onClick={() => { setReplacing(d); replaceInput.current.click(); }}><RefreshCw className="h-4 w-4" /></button>}
              <button className="btn-icon hover:!text-red-600" aria-label="Delete" onClick={() => setDel(d)}><Trash2 className="h-4 w-4" /></button>
            </li>
          ))}
        </ul>
      )}
      <input ref={replaceInput} hidden type="file" accept={TYPES.doc.accept} onChange={(e) => { replace(e.target.files?.[0]); e.target.value = ''; }} />
      {view && <FileViewer file={view} onClose={() => setView(null)} />}
      {del && <ConfirmDialog message="Delete this file permanently?" onConfirm={remove} onClose={() => setDel(null)} busy={busy} />}
    </div>
  );
}
