import { useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Pencil, ExternalLink, MapPin, Calendar } from 'lucide-react';
import { PageLoader, ErrorState } from '../../components/common/ui.jsx';
import AttachmentList from '../../components/uploads/AttachmentList.jsx';
import ExtractModal from '../../components/common/ExtractReviewModal.jsx';
import ResourceForm from '../../components/forms/ResourceForm.jsx';
import { useApi } from '../../hooks/useQueries.js';
import { useSave } from '../../hooks/useSave.js';
import { api } from '../../services/api.js';
import { parseInternshipLetter } from '../../utils/parsers.js';
import { internshipsCfg } from '../resourceConfigs.jsx';
import { DOC_TYPES } from '../../utils/constants.js';
import { fmtDate, cap } from '../../utils/format.js';
import { useToast } from '../../context/ToastContext.jsx';

const FIELDS = [
  { name: 'company', label: 'Company', type: 'text', apply: true, applyLabel: 'Apply to internship' },
  { name: 'candidateName', label: 'Candidate name', type: 'text' },
  { name: 'role', label: 'Role', type: 'text', apply: true, applyLabel: 'Apply to internship' },
  { name: 'location', label: 'Location', type: 'text', apply: true, applyLabel: 'Apply to internship' },
  { name: 'startDate', label: 'Start date', type: 'date', apply: true, applyLabel: 'Apply to internship' },
  { name: 'endDate', label: 'End date', type: 'date', apply: true, applyLabel: 'Apply to internship' },
  { name: 'joiningDate', label: 'Joining date', type: 'date' },
  { name: 'completionDate', label: 'Completion date', type: 'date' },
];

export default function InternshipDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const toast = useToast();
  const qc = useQueryClient();
  const save = useSave('internships');
  const { data, isLoading, error } = useApi(`/internships/${id}`);
  const docs = useApi(`/internships/${id}/documents`);
  const [edit, setEdit] = useState(false);
  const [extracting, setExtracting] = useState(null);
  const i = data?.item;
  if (isLoading) return <PageLoader />;
  if (error || !i) return <ErrorState error={error || { message: 'Internship not found' }} />;

  const onSaveExtraction = async (values, selected) => {
    await api.put(`/internships/${id}/documents/${extracting._id}`, { extractedDetails: values });
    if (selected.length) {
      const patch = Object.fromEntries(selected.filter((k) => values[k]).map((k) => [k, values[k]]));
      if (Object.keys(patch).length) await api.put(`/internships/${id}`, patch);
    }
    await qc.invalidateQueries();
    toast(selected.length ? 'Extraction saved and selected values applied' : 'Extraction saved; internship details unchanged');
  };

  return (
    <div>
      <Link to="/internships" className="inline-flex items-center gap-1 text-sm text-muted hover:text-ink mb-4"><ArrowLeft className="h-4 w-4" />Internships</Link>
      <div className="card p-5 mb-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="page-title">{i.role}</h1>
            <p className="text-muted">{i.company}{i.companyWebsite && <a className="ml-2 inline-flex items-center gap-1 text-accent-dark text-sm" href={i.companyWebsite} target="_blank" rel="noopener noreferrer">Website<ExternalLink className="h-3.5 w-3.5" /></a>}</p>
          </div>
          <button className="btn-ghost" onClick={() => setEdit(true)}><Pencil className="h-4 w-4" />Edit</button>
        </div>
        <div className="flex flex-wrap gap-x-5 gap-y-1 mt-3 text-sm text-slate-600">
          <span className="inline-flex items-center gap-1.5"><Calendar className="h-4 w-4 text-muted" />{fmtDate(i.startDate)}{i.endDate ? ` – ${fmtDate(i.endDate)}` : ''}</span>
          {i.location && <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4 text-muted" />{i.location}</span>}
          <span className="badge-accent">{cap(i.status)}</span><span className="badge">{cap(i.workMode)}</span>
          {i.department && <span className="badge">{i.department}</span>}
        </div>
        {i.technologies?.length > 0 && <div className="flex flex-wrap gap-1 mt-3">{i.technologies.map((t) => <span key={t} className="badge">{t}</span>)}</div>}
        {[['About', i.description], ['Responsibilities', i.responsibilities], ['Experience & learning', i.experienceNotes]].map(([h, t]) => t && <div key={h} className="mt-4"><h3 className="text-xs font-medium uppercase tracking-wide text-muted mb-1">{h}</h3><p className="text-sm whitespace-pre-wrap">{t}</p></div>)}
      </div>

      <h2 className="font-semibold mb-3">Documents</h2>
      <AttachmentList basePath={`/internships/${id}/documents`} items={docs.data?.items || []} itemsLoading={docs.isLoading} typeKey="documentType" typeOptions={DOC_TYPES} fileKind="doc" replaceable
        emptyText="Add the offer letter, joining letter, certificate or any other document this company issued. All are optional."
        extract={{ when: () => true, run: setExtracting }} />

      {extracting && <ExtractModal file={extracting.file} title={`Extract from ${extracting.file.originalName}`} parse={parseInternshipLetter} fields={FIELDS} onSave={onSaveExtraction} onClose={() => setExtracting(null)} applyHint="Formats vary between companies — please verify. Tick “Apply to internship” only for values you want to overwrite on this record." />}
      {edit && <ResourceForm title="Edit internship" fields={internshipsCfg.fields} item={i} submitLabel="Save changes" onClose={() => setEdit(false)}
        onSubmit={async (values) => { try { await save({ id, values, baseUpdatedAt: i.updatedAt }); toast('Changes saved'); setEdit(false); } catch (e) { toast(e.message, 'error'); } }} />}
    </div>
  );
}
