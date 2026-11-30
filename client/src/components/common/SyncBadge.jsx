import { Link } from 'react-router-dom';
import { CheckCircle2, CloudOff, RefreshCw, AlertTriangle } from 'lucide-react';
import { useOnline } from '../../offline/useOnline.js';
import { useOutboxStats } from '../../hooks/useQueries.js';

/** Global sync status: Synced / Pending Sync / Sync Failed (+ offline indicator). */
export default function SyncBadge() {
  const online = useOnline();
  const stats = useOutboxStats();
  let cfg = { icon: CheckCircle2, text: 'Synced', cls: 'text-emerald-700 bg-emerald-50' };
  if (stats.failed) cfg = { icon: AlertTriangle, text: `Sync Failed (${stats.failed})`, cls: 'text-red-700 bg-red-50' };
  else if (stats.pending) cfg = { icon: RefreshCw, text: `Pending Sync (${stats.pending})`, cls: 'text-amber-700 bg-amber-50' };
  if (!online) cfg = { icon: CloudOff, text: stats.pending ? `Offline · ${stats.pending} pending` : 'Offline', cls: 'text-slate-700 bg-slate-100' };
  const I = cfg.icon;
  return (
    <Link to="/settings#offline" className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${cfg.cls}`} title="Offline & sync status">
      <I className="h-3.5 w-3.5" /><span>{cfg.text}</span>
    </Link>
  );
}
