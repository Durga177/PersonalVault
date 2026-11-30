import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FolderKanban, Briefcase, CalendarDays, Award, Trophy, GraduationCap, ArrowRight, HardDrive } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { useAuth } from '../../context/AuthContext.jsx';
import { useApi } from '../../hooks/useQueries.js';
import { QUICK_ACTIONS } from '../../components/common/Layout.jsx';
import { Spinner } from '../../components/common/ui.jsx';
import { TYPE_META } from '../../utils/constants.js';
import { fmtBytes, fmtDate, timeAgo } from '../../utils/format.js';

const CARDS = [
  { key: 'projects', label: 'Projects', icon: FolderKanban, to: '/projects' },
  { key: 'internships', label: 'Internships', icon: Briefcase, to: '/internships' },
  { key: 'events', label: 'Events', icon: CalendarDays, to: '/events' },
  { key: 'certificates', label: 'Certificates', icon: Award, to: '/certificates' },
  { key: 'achievements', label: 'Achievements', icon: Trophy, to: '/certificates?tab=achievement' },
  { key: 'courses', label: 'Courses', icon: GraduationCap, to: '/certificates?tab=course' },
];

export default function Dashboard() {
  const { user } = useAuth();
  const stats = useApi('/dashboard/stats');
  const activity = useApi('/dashboard/recent-activity');
  const preview = useApi('/dashboard/timeline-preview');
  const storage = useApi('/dashboard/storage');
  const timeline = useApi('/timeline');

  const perYear = Object.entries((timeline.data?.items || []).reduce((a, i) => { const y = new Date(i.date).getFullYear(); a[y] = (a[y] || 0) + 1; return a; }, {})).sort(([a], [b]) => a - b).map(([year, entries]) => ({ year, entries }));
  const pct = storage.data ? Math.min(100, (storage.data.usedBytes / storage.data.quotaBytes) * 100) : 0;

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
        <p className="text-xs text-muted">{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
        <h1 className="text-2xl font-semibold tracking-tight mt-1">Welcome back, {user?.name?.split(' ')[0]} — your journey, your achievements, all in one place.</h1>
      </motion.div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
        {CARDS.map((c) => (
          <Link key={c.key} to={c.to} className="card p-4 hover:border-accent/40 hover:shadow-md transition">
            <div className="flex items-center justify-between"><span className="h-9 w-9 rounded-lg bg-accent-soft text-accent flex items-center justify-center"><c.icon className="h-[18px] w-[18px]" /></span><ArrowRight className="h-4 w-4 text-slate-300" /></div>
            <p className="text-2xl font-semibold mt-3">{stats.data ? stats.data[c.key] : <Spinner className="h-5 w-5" />}</p>
            <p className="text-sm text-muted">{c.label}</p>
          </Link>
        ))}
      </div>

      <div className="card p-4">
        <h2 className="text-sm font-semibold mb-3">Quick actions</h2>
        <div className="flex flex-wrap gap-2">{QUICK_ACTIONS.map((a) => <Link key={a.to} to={a.to} className="btn-ghost"><a.icon className="h-4 w-4 text-accent" />{a.label}</Link>)}</div>
      </div>

      <div className="grid lg:grid-cols-5 gap-6">
        <section className="card p-4 lg:col-span-3">
          <div className="flex items-center justify-between mb-3"><h2 className="text-sm font-semibold">Professional timeline</h2><Link to="/timeline" className="text-xs font-medium text-accent-dark">View full timeline</Link></div>
          {preview.isLoading ? <Spinner /> : !preview.data?.items?.length ? <p className="text-sm text-muted py-6 text-center">Your timeline builds itself as you add internships, projects, events and certificates.</p> : (
            <ol className="relative border-l border-line ml-2 space-y-4">
              {preview.data.items.map((i) => (
                <li key={i.type + i.id} className="pl-4 relative">
                  <span className="absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full bg-accent" />
                  <Link to={i.path} className="text-sm font-medium hover:text-accent-dark">{i.title}</Link>
                  <p className="text-xs text-muted">{TYPE_META[i.type]?.label} · {fmtDate(i.date)}</p>
                </li>
              ))}
            </ol>
          )}
        </section>

        <div className="lg:col-span-2 space-y-6">
          <section className="card p-4">
            <h2 className="text-sm font-semibold mb-3">Recent activity</h2>
            {activity.isLoading ? <Spinner /> : !activity.data?.items?.length ? <p className="text-sm text-muted py-4 text-center">Nothing yet.</p> : (
              <ul className="space-y-2.5">{activity.data.items.map((a) => (
                <li key={a._id} className="text-sm flex gap-2"><span className="text-muted shrink-0 w-14 text-xs pt-0.5">{timeAgo(a.createdAt)}</span><span className="min-w-0 break-words"><span className="capitalize">{a.action}</span> {a.entityType}{a.title ? <>: <span className="font-medium">{a.title}</span></> : ''}</span></li>
              ))}</ul>
            )}
          </section>
          <section className="card p-4">
            <h2 className="text-sm font-semibold mb-3 flex items-center gap-2"><HardDrive className="h-4 w-4 text-muted" />Storage</h2>
            {storage.data ? (<>
              <div className="h-2 rounded-full bg-slate-100 overflow-hidden"><div className={`h-full rounded-full ${pct > 90 ? 'bg-red-500' : 'bg-accent'}`} style={{ width: `${Math.max(pct, 1)}%` }} /></div>
              <p className="text-xs text-muted mt-2">{fmtBytes(storage.data.usedBytes)} of {fmtBytes(storage.data.quotaBytes)} used · {storage.data.fileCount} files</p>
            </>) : <Spinner />}
          </section>
        </div>
      </div>

      {perYear.length > 1 && (
        <section className="card p-4">
          <h2 className="text-sm font-semibold mb-3">Entries per year</h2>
          <div className="h-48"><ResponsiveContainer width="100%" height="100%">
            <BarChart data={perYear} margin={{ left: -20, right: 8 }}><CartesianGrid stroke="#E5EAF0" vertical={false} /><XAxis dataKey="year" tickLine={false} axisLine={false} fontSize={12} /><YAxis allowDecimals={false} tickLine={false} axisLine={false} fontSize={12} /><Tooltip cursor={{ fill: '#F1F5F9' }} /><Bar dataKey="entries" fill="#356AE6" radius={[4, 4, 0, 0]} maxBarSize={36} /></BarChart>
          </ResponsiveContainer></div>
        </section>
      )}
    </div>
  );
}
