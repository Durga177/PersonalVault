import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Download, RefreshCw, Trash2, CloudOff, HardDrive } from 'lucide-react';
import { PageHeader, Modal, Spinner } from '../../components/common/ui.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useOutboxStats } from '../../hooks/useQueries.js';
import { useInstallPrompt } from '../../hooks/useInstallPrompt.js';
import { useOnline } from '../../offline/useOnline.js';
import { retryFailed, discardOp, processOutbox } from '../../offline/sync.js';
import { db, clearOfflineData } from '../../offline/db.js';
import { api } from '../../services/api.js';
import { useToast } from '../../context/ToastContext.jsx';
import { fmtBytes } from '../../utils/format.js';

const Row = ({ k, v }) => v ? <div className="flex gap-3 text-sm py-1.5"><dt className="w-28 shrink-0 text-muted">{k}</dt><dd className="min-w-0 break-words">{v}</dd></div> : null;

export default function Settings() {
  const { user, refresh, logout } = useAuth();
  const toast = useToast();
  const qc = useQueryClient();
  const online = useOnline();
  const stats = useOutboxStats();
  const { canInstall, install } = useInstallPrompt();
  const [name, setName] = useState(user?.name || '');
  const [saving, setSaving] = useState(false);
  const [del, setDel] = useState(false);
  const [pw, setPw] = useState('');
  const [offline, setOffline] = useState({ pages: 0, files: 0, bytes: 0, quota: null });

  const loadOffline = async () => {
    const files = await db.offlineFiles.toArray();
    const est = await navigator.storage?.estimate?.().catch(() => null);
    setOffline({ pages: await db.cache.count(), files: files.length, bytes: files.reduce((s, f) => s + (f.blob?.size || 0), 0), quota: est });
  };
  useEffect(() => { loadOffline(); }, [stats.all.length]);
  useEffect(() => { if (window.location.hash === '#offline') document.getElementById('offline')?.scrollIntoView(); }, []);

  const saveName = async () => {
    setSaving(true);
    try { await api.put('/auth/me', { name }); await refresh(); toast('Profile updated'); } catch (e) { toast(e.message, 'error'); } finally { setSaving(false); }
  };
  const removeAccount = async () => {
    setSaving(true);
    try { await api.del('/auth/account', { password: pw }); await clearOfflineData(); await db.outbox.clear(); toast('Account and all files deleted'); window.location.href = '/login'; } catch (e) { toast(e.message, 'error'); setSaving(false); }
  };
  const profile = user?.profile || {};

  return (
    <div className="max-w-3xl">
      <PageHeader title="Settings" description="Your profile, offline data and account." />

      <section className="card p-5 mb-6">
        <h2 className="font-semibold mb-3">Profile</h2>
        <div className="flex gap-2 items-end"><div className="flex-1"><label className="label" htmlFor="nm">Full name</label><input id="nm" className="input" value={name} onChange={(e) => setName(e.target.value)} /></div><button className="btn-primary" disabled={saving || name.trim().length < 2 || name === user?.name} onClick={saveName}>Save</button></div>
        <dl className="mt-4 border-t border-line pt-3">
          <Row k="Email" v={user?.email} /><Row k="Phone" v={profile.phone} /><Row k="College" v={profile.college} /><Row k="Degree" v={profile.degree} />
          <Row k="Skills" v={profile.skills?.join(', ')} /><Row k="Links" v={profile.links?.join(', ')} />
        </dl>
        <p className="text-xs text-muted mt-2">Profile details are filled only from resume extractions you approve in the Resume Vault.</p>
      </section>

      <section id="offline" className="card p-5 mb-6">
        <h2 className="font-semibold mb-1 flex items-center gap-2"><CloudOff className="h-4 w-4 text-muted" />Offline & sync</h2>
        <p className="text-sm text-muted mb-4">You are {online ? 'online' : 'offline'}. First login and the first data sync need internet. Afterwards you can read previously loaded records, view files you saved for offline, and create new records that sync automatically. Editing and deleting need a connection.</p>
        <div className="grid sm:grid-cols-3 gap-3 text-sm mb-4">
          <div className="rounded-lg bg-slate-50 p-3"><p className="text-muted text-xs">Cached pages</p><p className="font-semibold">{offline.pages}</p></div>
          <div className="rounded-lg bg-slate-50 p-3"><p className="text-muted text-xs">Files saved for offline</p><p className="font-semibold">{offline.files} · {fmtBytes(offline.bytes)}</p></div>
          <div className="rounded-lg bg-slate-50 p-3"><p className="text-muted text-xs flex items-center gap-1"><HardDrive className="h-3 w-3" />Browser storage</p><p className="font-semibold">{offline.quota?.quota ? `${fmtBytes(offline.quota.usage)} / ${fmtBytes(offline.quota.quota)}` : 'n/a'}</p></div>
        </div>
        <h3 className="text-sm font-medium mb-2">Sync queue ({stats.all.length})</h3>
        {!stats.all.length ? <p className="text-sm text-muted">Everything is synced.</p> : (
          <ul className="divide-y divide-line border border-line rounded-lg">
            {stats.all.map((o) => (
              <li key={o.opId} className="flex items-center gap-3 px-3 py-2 text-sm">
                <span className={`badge ${o.status === 'failed' ? '!bg-red-50 !text-red-700' : '!bg-amber-50 !text-amber-700'}`}>{o.status === 'failed' ? 'Sync Failed' : 'Pending Sync'}</span>
                <span className="flex-1 min-w-0 truncate">{o.resource}: {o.payload?.title || o.payload?.company || o.payload?.displayName || o.payload?.name || 'record'}{o.error ? ` — ${o.error}` : ''}</span>
                <button className="btn-icon hover:!text-red-600" aria-label="Discard" onClick={() => window.confirm('Discard this unsynced record and its queued file?') && discardOp(o.opId)}><Trash2 className="h-4 w-4" /></button>
              </li>
            ))}
          </ul>
        )}
        <div className="flex flex-wrap gap-2 mt-4">
          <button className="btn-ghost" disabled={!online || !stats.all.length} onClick={async () => { await retryFailed(qc); await processOutbox(qc); toast('Sync attempted', 'info'); }}><RefreshCw className="h-4 w-4" />Sync now</button>
          <button className="btn-ghost" onClick={async () => { if (stats.pending + stats.failed && !window.confirm('You have unsynced records. Clearing the offline cache keeps them, but removes cached pages and offline files. Continue?')) return; await clearOfflineData(); await loadOffline(); toast('Offline cache cleared', 'info'); }}>Clear offline cache</button>
          {canInstall && <button className="btn-primary" onClick={install}><Download className="h-4 w-4" />Install app</button>}
        </div>
        <p className="text-xs text-muted mt-3">Browsers can evict site data under storage pressure, so keep important originals elsewhere until they show as synced. iPhone/iPad: use Share → Add to Home Screen to install.</p>
      </section>

      <section className="card p-5 border-red-200">
        <h2 className="font-semibold text-red-700 mb-1">Delete account</h2>
        <p className="text-sm text-muted mb-3">Permanently deletes your account, every record and every stored file. This cannot be undone.</p>
        <button className="btn-danger" onClick={() => setDel(true)}><Trash2 className="h-4 w-4" />Delete my account</button>
      </section>

      {del && <Modal title="Delete account" onClose={() => setDel(false)} footer={<><button className="btn-ghost" onClick={() => setDel(false)}>Cancel</button><button className="btn-danger" disabled={!pw || saving} onClick={removeAccount}>{saving && <Spinner className="h-4 w-4 text-white" />}Delete everything</button></>}>
        <p className="text-sm text-slate-600 mb-3">Enter your password to confirm.</p><input type="password" autoComplete="current-password" className="input" value={pw} onChange={(e) => setPw(e.target.value)} aria-label="Password" />
      </Modal>}
    </div>
  );
}
