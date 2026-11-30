import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Pencil, Github, Globe, BookOpen, Share2 } from 'lucide-react';
import { PageLoader, ErrorState } from '../../components/common/ui.jsx';
import AttachmentList from '../../components/uploads/AttachmentList.jsx';
import ExtractModal from '../../components/common/ExtractReviewModal.jsx';
import ResourceForm from '../../components/forms/ResourceForm.jsx';
import ShareModal from './ShareModal.jsx';
import { useApi } from '../../hooks/useQueries.js';
import { useSave } from '../../hooks/useSave.js';
import { api } from '../../services/api.js';
import { parseReport } from '../../utils/parsers.js';
import { projectsCfg } from '../resourceConfigs.jsx';
import { MEDIA_TYPES } from '../../utils/constants.js';
import { fmtDate, cap } from '../../utils/format.js';
import { useToast } from '../../context/ToastContext.jsx';

const FIELDS = [
  { name: 'title', label: 'Title', type: 'text', apply: true, applyLabel: 'Apply to project' },
  { name: 'objective', label: 'Objective', type: 'textarea', apply: true, applyLabel: 'Apply to project' },
  { name: 'problemStatement', label: 'Problem statement', type: 'textarea', apply: true, applyLabel: 'Apply to project' },
  { name: 'technologies', label: 'Technologies', type: 'list', apply: true, applyLabel: 'Apply to project' },
  { name: 'keywords', label: 'Keywords', type: 'list' },
];

const Section = ({ title, children }) => children ? <section className="mt-5"><h3 className="text-xs font-medium uppercase tracking-wide text-muted mb-1">{title}</h3><div className="text-sm whitespace-pre-wrap">{children}</div></section> : null;

export default function ProjectDetail() {
  const { id } = useParams();
  const toast = useToast();
  const qc = useQueryClient();
  const save = useSave('projects');
  const { data, isLoading, error } = useApi(`/projects/${id}`);
  const media = useApi(`/projects/${id}/media`);
  const [edit, setEdit] = useState(false);
  const [share, setShare] = useState(false);
  const [extracting, setExtracting] = useState(null);
  const p = data?.item;
  if (isLoading) return <PageLoader />;
  if (error || !p) return <ErrorState error={error || { message: 'Project not found' }} />;

  const onSaveExtraction = async (values, selected) => {
    const patch = Object.fromEntries(selected.filter((k) => (Array.isArray(values[k]) ? values[k].length : values[k])).map((k) => [k, values[k]]));
    if (Object.keys(patch).length) await api.put(`/projects/${id}`, patch); // only user-ticked fields; nothing is replaced automatically
    await qc.invalidateQueries();
    toast(Object.keys(patch).length ? 'Selected values applied to the project' : 'Nothing applied — project unchanged', 'info');
  };
  const links = [[p.githubUrl, 'GitHub', Github], [p.liveUrl, 'Live demo', Globe], [p.documentationUrl, 'Documentation', BookOpen]].filter(([u]) => u);

  return (
    <div>
      <Link to="/projects" className="inline-flex items-center gap-1 text-sm text-muted hover:text-ink mb-4"><ArrowLeft className="h-4 w-4" />Projects</Link>
      <div className="card p-5 mb-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="page-title">{p.title}</h1>
            {p.shortDescription && <p className="text-muted mt-1">{p.shortDescription}</p>}
            <div className="flex flex-wrap items-center gap-2 mt-2"><span className="badge-accent">{cap(p.category)}</span>{p.startDate && <span className="text-xs text-muted">{fmtDate(p.startDate, { month: 'short', year: 'numeric' })}{p.endDate ? ` – ${fmtDate(p.endDate, { month: 'short', year: 'numeric' })}` : ''}</span>}</div>
          </div>
          <div className="flex gap-2 shrink-0"><button className="btn-ghost" onClick={() => setShare(true)}><Share2 className="h-4 w-4" />Share</button><button className="btn-ghost" onClick={() => setEdit(true)}><Pencil className="h-4 w-4" />Edit</button></div>
        </div>
        {links.length > 0 && <div className="flex flex-wrap gap-2 mt-4">{links.map(([u, l, I]) => <a key={l} href={u} target="_blank" rel="noopener noreferrer" className="btn-ghost !min-h-[34px] !py-1"><I className="h-4 w-4" />{l}</a>)}</div>}
        {p.technologies?.length > 0 && <div className="flex flex-wrap gap-1 mt-4">{p.technologies.map((t) => <span key={t} className="badge">{t}</span>)}</div>}
        <Section title="Overview">{p.description}</Section>
        <Section title="Problem statement">{p.problemStatement}</Section>
        <Section title="Objective">{p.objective}</Section>
        <Section title="My contribution">{p.contribution}</Section>
      </div>

      <h2 className="font-semibold mb-3">Media, reports & demo</h2>
      <AttachmentList basePath={`/projects/${id}/media`} items={media.data?.items || []} itemsLoading={media.isLoading} typeKey="mediaType" typeOptions={MEDIA_TYPES}
        emptyText="Add screenshots, a demo video (up to 100 MB), your report or presentation."
        extract={{ when: (d) => d.mediaType === 'report', run: setExtracting }} />

      {extracting && <ExtractModal file={extracting.file} title={`Extract from ${extracting.file.originalName}`} parse={parseReport} fields={FIELDS} onSave={onSaveExtraction} onClose={() => setExtracting(null)} applyHint="Tick “Apply to project” only for values you want to replace on this project." />}
      {share && <ShareModal project={p} onClose={() => setShare(false)} />}
      {edit && <ResourceForm title="Edit project" fields={projectsCfg.fields} item={p} submitLabel="Save changes" onClose={() => setEdit(false)}
        onSubmit={async (values) => { try { await save({ id, values, baseUpdatedAt: p.updatedAt }); toast('Changes saved'); setEdit(false); } catch (e) { toast(e.message, 'error'); } }} />}
    </div>
  );
}
