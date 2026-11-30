import { useEffect, useState } from 'react';
import { Copy, Link2Off } from 'lucide-react';
import { Modal, Spinner } from '../../components/common/ui.jsx';
import { api } from '../../services/api.js';
import { useToast } from '../../context/ToastContext.jsx';

const FIELDS = [
  ['description', 'Detailed description'], ['problemStatement', 'Problem statement'], ['objective', 'Objective'],
  ['technologies', 'Technologies'], ['contribution', 'My contribution'], ['links', 'GitHub / demo / docs links'], ['media', 'Images & demo video'],
];

export default function ShareModal({ project, onClose }) {
  const toast = useToast();
  const [status, setStatus] = useState(null);
  const [fields, setFields] = useState(['description', 'technologies', 'links']);
  const [expiresAt, setExpiresAt] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [link, setLink] = useState('');

  useEffect(() => { api.get(`/projects/${project._id}/share`).then(setStatus).catch((e) => toast(e.message, 'error')); }, [project._id]); // eslint-disable-line

  const create = async () => {
    setBusy(true);
    try {
      const { path } = await api.post(`/projects/${project._id}/share`, { allowedFields: fields, expiresAt: expiresAt || undefined, password: password || undefined });
      setLink(`${window.location.origin}${path}`);
      setStatus({ shared: true, allowedFields: fields, hasPassword: !!password, expiresAt: expiresAt || null });
    } catch (e) { toast(e.message, 'error'); } finally { setBusy(false); }
  };
  const revoke = async () => {
    setBusy(true);
    try { await api.del(`/projects/${project._id}/share`); setStatus({ shared: false }); setLink(''); toast('Sharing revoked — the old link no longer works'); } catch (e) { toast(e.message, 'error'); } finally { setBusy(false); }
  };
  const toggle = (k) => setFields((f) => (f.includes(k) ? f.filter((x) => x !== k) : [...f, k]));

  return (
    <Modal title={`Share “${project.title}”`} onClose={onClose}>
      {!status ? <Spinner className="mx-auto" /> : (
        <div className="space-y-4 text-sm">
          <p className="text-muted">Creates a read-only link to this one project. Your dashboard, other projects and internship documents are never exposed.</p>
          {status.shared && !link && <p className="rounded-lg bg-emerald-50 text-emerald-800 px-3 py-2">A share link is active{status.expiresAt ? ` until ${new Date(status.expiresAt).toLocaleDateString()}` : ''}{status.hasPassword ? ' (password protected)' : ''}. The link itself is only shown once, when created — create a new one to get a fresh link (this replaces the old one).</p>}
          <fieldset><legend className="label">What visitors can see</legend>
            <p className="text-xs text-muted mb-2">Title, short description and category are always shown.</p>
            <div className="grid sm:grid-cols-2 gap-1">{FIELDS.map(([k, l]) => <label key={k} className="flex items-center gap-2 min-h-[36px]"><input type="checkbox" className="accent-[#356AE6]" checked={fields.includes(k)} onChange={() => toggle(k)} />{l}</label>)}</div>
          </fieldset>
          <div className="grid sm:grid-cols-2 gap-3">
            <div><label className="label">Expires on (optional)</label><input type="date" className="input" min={new Date().toISOString().slice(0, 10)} value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} /></div>
            <div><label className="label">Password (optional)</label><input type="password" autoComplete="new-password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Min 4 characters" /></div>
          </div>
          {link && (
            <div className="rounded-lg border border-line bg-slate-50 p-3">
              <p className="label">Your share link (copy it now)</p>
              <div className="flex gap-2"><input readOnly className="input" value={link} onFocus={(e) => e.target.select()} /><button className="btn-ghost" onClick={() => { navigator.clipboard?.writeText(link); toast('Link copied'); }}><Copy className="h-4 w-4" />Copy</button></div>
            </div>
          )}
          <div className="flex flex-wrap gap-2 justify-end pt-2">
            {status.shared && <button className="btn-ghost text-red-600" disabled={busy} onClick={revoke}><Link2Off className="h-4 w-4" />Revoke link</button>}
            <button className="btn-primary" disabled={busy} onClick={create}>{busy && <Spinner className="h-4 w-4 text-white" />}{status.shared ? 'Create new link' : 'Create share link'}</button>
          </div>
        </div>
      )}
    </Modal>
  );
}
