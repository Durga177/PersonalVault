import { useState } from 'react';
import { ScanText } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import ExtractModal from '../../components/common/ExtractReviewModal.jsx';
import { parseResume } from '../../utils/parsers.js';
import { api } from '../../services/api.js';
import { useToast } from '../../context/ToastContext.jsx';

const FIELDS = [
  { name: 'name', label: 'Name', type: 'text' },
  { name: 'email', label: 'Email', type: 'text' },
  { name: 'phone', label: 'Phone', type: 'text', apply: true, applyLabel: 'Add to profile' },
  { name: 'college', label: 'College', type: 'text', apply: true, applyLabel: 'Add to profile' },
  { name: 'degree', label: 'Degree', type: 'text', apply: true, applyLabel: 'Add to profile' },
  { name: 'skills', label: 'Skills', type: 'list', apply: true, applyLabel: 'Add to profile' },
  { name: 'links', label: 'Professional links', type: 'list', apply: true, applyLabel: 'Add to profile' },
  { name: 'education', label: 'Education lines', type: 'list' },
  { name: 'projects', label: 'Projects', type: 'list' },
  { name: 'internships', label: 'Internships / experience', type: 'list' },
  { name: 'certifications', label: 'Certifications', type: 'list' },
];

export default function ResumeExtract({ item }) {
  const [open, setOpen] = useState(false);
  const toast = useToast();
  const qc = useQueryClient();
  if (!item.file?._id) return null;
  const onSave = async (values, selected) => {
    const profile = Object.fromEntries(selected.filter((k) => ['phone', 'college', 'degree', 'skills', 'links'].includes(k)).map((k) => [k, values[k]]));
    await api.post(`/resumes/${item._id}/extract`, { details: values, applyToProfile: selected.length > 0, profile });
    await qc.invalidateQueries();
    toast(selected.length ? 'Details saved and profile updated with the fields you selected' : 'Reviewed details saved (profile unchanged)');
  };
  return (
    <>
      <button className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-accent-dark hover:underline" onClick={() => setOpen(true)}><ScanText className="h-3.5 w-3.5" />Extract details</button>
      {open && <ExtractModal file={item.file} title={`Extract from “${item.displayName}”`} parse={parseResume} fields={FIELDS} onSave={onSave} onClose={() => setOpen(false)} applyHint="Tick “Add to profile” only for values you want copied into your profile; existing profile data is never overwritten automatically." />}
    </>
  );
}
