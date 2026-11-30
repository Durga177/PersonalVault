import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, History, Briefcase, FolderKanban, CalendarDays, Award, Trophy, GraduationCap } from 'lucide-react';
import { PageHeader, EmptyState, ErrorState, PageLoader } from '../../components/common/ui.jsx';
import { useApi } from '../../hooks/useQueries.js';
import { TYPE_META } from '../../utils/constants.js';
import { fmtDate } from '../../utils/format.js';

const ICONS = { internship: Briefcase, project: FolderKanban, event: CalendarDays, certificate: Award, achievement: Trophy, course: GraduationCap };

export default function Timeline() {
  const { data, isLoading, error, refetch } = useApi('/timeline'); // generated from the original records on every request
  const [type, setType] = useState('all');
  const [closed, setClosed] = useState({});
  const items = data?.items || [];
  const groups = useMemo(() => {
    const g = {};
    items.filter((i) => type === 'all' || i.type === type).forEach((i) => { const y = new Date(i.date).getFullYear(); (g[y] = g[y] || []).push(i); });
    return Object.entries(g).sort(([a], [b]) => b - a);
  }, [items, type]);

  return (
    <div>
      <PageHeader title="Professional Timeline" description="Generated automatically from your internships, projects, events and certificates. Select an entry to open its record." />
      <div className="flex flex-wrap gap-2 mb-6" role="tablist">
        {['all', ...Object.keys(TYPE_META)].map((t) => (
          <button key={t} role="tab" aria-selected={type === t} onClick={() => setType(t)} className={`rounded-full px-3 py-1.5 text-sm border ${type === t ? 'bg-accent text-white border-accent' : 'bg-white border-line text-slate-600 hover:bg-slate-50'}`}>{t === 'all' ? 'All' : TYPE_META[t].label}</button>
        ))}
      </div>
      {isLoading ? <PageLoader /> : error && !items.length ? <ErrorState error={error} retry={refetch} /> : !groups.length ? <EmptyState icon={History} title="Nothing on your timeline yet" text="Add an internship, project, event or certificate and it will appear here automatically." /> : (
        <div className="space-y-6">
          {groups.map(([year, list]) => (
            <section key={year}>
              <button className="flex items-center gap-2 mb-3 text-lg font-semibold" aria-expanded={!closed[year]} onClick={() => setClosed((c) => ({ ...c, [year]: !c[year] }))}>
                <ChevronDown className={`h-5 w-5 text-muted transition-transform ${closed[year] ? '-rotate-90' : ''}`} />{year}<span className="text-sm font-normal text-muted">{list.length} {list.length === 1 ? 'entry' : 'entries'}</span>
              </button>
              <AnimatePresence initial={false}>
                {!closed[year] && (
                  <motion.ol initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="relative border-l-2 border-line ml-3 space-y-3 overflow-hidden">
                    {list.map((i) => { const I = ICONS[i.type]; const m = TYPE_META[i.type]; return (
                      <li key={i.type + i.id} className="pl-6 relative">
                        <span className="absolute -left-[13px] top-3 h-6 w-6 rounded-full bg-white border border-line flex items-center justify-center"><I className="h-3.5 w-3.5 text-accent" /></span>
                        <Link to={i.path} className="card block p-3.5 hover:border-accent/40 transition">
                          <div className="flex items-start justify-between gap-2"><p className="font-medium break-words">{i.title}</p><span className={`text-[11px] border rounded-full px-2 py-0.5 shrink-0 ${m.color}`}>{m.label}</span></div>
                          <p className="text-xs text-muted mt-1">{[i.subtitle, fmtDate(i.date)].filter(Boolean).join(' · ')}</p>
                        </Link>
                      </li>
                    ); })}
                  </motion.ol>
                )}
              </AnimatePresence>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
