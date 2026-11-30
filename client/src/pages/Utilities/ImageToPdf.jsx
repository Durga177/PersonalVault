import { useEffect, useRef, useState } from 'react';
import { RotateCw, Trash2, GripVertical, FilePlus2, Download, Save, ImagePlus } from 'lucide-react';
import { PageHeader, Spinner, EmptyState } from '../../components/common/ui.jsx';
import ResourceForm from '../../components/forms/ResourceForm.jsx';
import { imagesToPdf } from '../../utils/pdfTools.js';
import { saveBlob } from '../../components/document-viewer/FileViewer.jsx';
import { useSave } from '../../hooks/useSave.js';
import { useToast } from '../../context/ToastContext.jsx';
import { certificatesCfg, resumesCfg } from '../resourceConfigs.jsx';

export default function ImageToPdf() {
  const toast = useToast();
  const input = useRef();
  const [items, setItems] = useState([]); // {id, file, url, rotation}
  const [size, setSize] = useState('a4');
  const [busy, setBusy] = useState(false);
  const [pdf, setPdf] = useState(null); // {blob, url}
  const [dragId, setDragId] = useState(null);
  const [saveAs, setSaveAs] = useState(null);
  const saveCert = useSave('certificates');
  const saveResume = useSave('resumes');

  useEffect(() => () => { items.forEach((i) => URL.revokeObjectURL(i.url)); pdf && URL.revokeObjectURL(pdf.url); }, []); // eslint-disable-line

  const invalidate = () => setPdf((p) => { p && URL.revokeObjectURL(p.url); return null; });
  const add = (files) => {
    const ok = [...files].filter((f) => ['image/jpeg', 'image/png'].includes(f.type));
    if (ok.length !== files.length) toast('Only JPG and PNG images are supported; others were skipped.', 'error');
    setItems((s) => [...s, ...ok.map((file) => ({ id: crypto.randomUUID(), file, url: URL.createObjectURL(file), rotation: 0 }))]);
    invalidate();
  };
  const update = (id, fn) => { setItems((s) => s.map((i) => (i.id === id ? fn(i) : i))); invalidate(); };
  const remove = (id) => { setItems((s) => { const g = s.find((i) => i.id === id); g && URL.revokeObjectURL(g.url); return s.filter((i) => i.id !== id); }); invalidate(); };
  const move = (from, to) => { setItems((s) => { const a = [...s]; const [m] = a.splice(from, 1); a.splice(to, 0, m); return a; }); invalidate(); };
  const drop = (toId) => { if (!dragId || dragId === toId) return; move(items.findIndex((i) => i.id === dragId), items.findIndex((i) => i.id === toId)); setDragId(null); };

  const generate = async () => {
    setBusy(true);
    try {
      const blob = await imagesToPdf(items, { pageSize: size });
      invalidate();
      setPdf({ blob, url: URL.createObjectURL(blob) });
    } catch (e) { toast(e.message || 'Could not create the PDF', 'error'); } finally { setBusy(false); }
  };
  const pdfFile = () => new File([pdf.blob], 'combined-images.pdf', { type: 'application/pdf' });

  return (
    <div>
      <PageHeader title="Image to PDF" description="Combine JPG/PNG images into one PDF. Everything happens in your browser, so it also works offline." />
      <div className="card p-4 mb-4 flex flex-wrap items-center gap-3">
        <button className="btn-primary" onClick={() => input.current.click()}><ImagePlus className="h-4 w-4" />Add images</button>
        <input ref={input} hidden multiple type="file" accept="image/jpeg,image/png" onChange={(e) => { add(e.target.files); e.target.value = ''; }} />
        <label className="flex items-center gap-2 text-sm">Page size
          <select className="input !w-36" value={size} onChange={(e) => { setSize(e.target.value); invalidate(); }}><option value="a4">A4</option><option value="letter">Letter</option><option value="fit">Fit to image</option></select>
        </label>
        <span className="text-xs text-muted">JPG or PNG · drag cards to reorder</span>
        <button className="btn-primary ml-auto" disabled={!items.length || busy} onClick={generate}>{busy ? <Spinner className="h-4 w-4 text-white" /> : <FilePlus2 className="h-4 w-4" />}Generate PDF</button>
      </div>

      {!items.length ? <EmptyState icon={ImagePlus} title="No images yet" text="Add photos or scans, arrange them, then generate a single PDF." /> : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 mb-6">
          {items.map((i, idx) => (
            <div key={i.id} draggable onDragStart={() => setDragId(i.id)} onDragOver={(e) => e.preventDefault()} onDrop={() => drop(i.id)} className={`card p-2 ${dragId === i.id ? 'opacity-50' : ''}`}>
              <div className="aspect-[3/4] bg-slate-100 rounded overflow-hidden flex items-center justify-center"><img src={i.url} alt={`Page ${idx + 1}`} className="max-h-full max-w-full object-contain transition-transform" style={{ transform: `rotate(${i.rotation}deg)`, maxHeight: i.rotation % 180 ? '75%' : '100%' }} /></div>
              <div className="flex items-center gap-0.5 mt-2">
                <GripVertical className="h-4 w-4 text-slate-300 cursor-grab" aria-hidden />
                <span className="text-xs text-muted flex-1">Page {idx + 1}</span>
                <button className="btn-icon !min-h-[32px] !min-w-[32px] !p-1" disabled={idx === 0} onClick={() => move(idx, idx - 1)} aria-label="Move earlier">↑</button>
                <button className="btn-icon !min-h-[32px] !min-w-[32px] !p-1" disabled={idx === items.length - 1} onClick={() => move(idx, idx + 1)} aria-label="Move later">↓</button>
                <button className="btn-icon !min-h-[32px] !min-w-[32px] !p-1" onClick={() => update(i.id, (x) => ({ ...x, rotation: (x.rotation + 90) % 360 }))} aria-label="Rotate"><RotateCw className="h-4 w-4" /></button>
                <button className="btn-icon !min-h-[32px] !min-w-[32px] !p-1 hover:!text-red-600" onClick={() => remove(i.id)} aria-label="Remove"><Trash2 className="h-4 w-4" /></button>
              </div>
            </div>
          ))}
        </div>
      )}

      {pdf && (
        <section className="card p-4">
          <div className="flex flex-wrap items-center gap-2 mb-3"><h2 className="font-semibold mr-auto">Preview</h2>
            <button className="btn-ghost" onClick={() => saveBlob(pdf.blob, 'combined-images.pdf')}><Download className="h-4 w-4" />Download</button>
            <button className="btn-ghost" onClick={() => setSaveAs('resumes')}><Save className="h-4 w-4" />Save as resume</button>
            <button className="btn-ghost" onClick={() => setSaveAs('certificates')}><Save className="h-4 w-4" />Save as certificate</button>
          </div>
          <iframe title="PDF preview" src={pdf.url} className="w-full h-[70vh] rounded border border-line bg-slate-100" />
        </section>
      )}

      {saveAs && (
        <ResourceForm title={saveAs === 'resumes' ? 'Save PDF as a resume' : 'Save PDF as a certificate'} fields={(saveAs === 'resumes' ? resumesCfg : certificatesCfg).fields.filter((f) => !f.type.startsWith('relation'))} initialFiles={{ file: pdfFile() }} submitLabel="Save to PersonalVault" onClose={() => setSaveAs(null)}
          onSubmit={async (values, files) => {
            try { const r = await (saveAs === 'resumes' ? saveResume : saveCert)({ values, files }); toast(r.queued ? 'Saved on this device — will sync when online' : 'Saved to PersonalVault', r.queued ? 'info' : 'success'); setSaveAs(null); } catch (e) { toast(e.message, 'error'); }
          }} />
      )}
    </div>
  );
}
