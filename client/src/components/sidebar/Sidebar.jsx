import { useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { LayoutDashboard, Award, FileText, Briefcase, FolderKanban, CalendarDays, History, Link2, Settings, LogOut, ChevronsLeft, ChevronsRight, ChevronRight, FileImage, ShieldCheck } from 'lucide-react';
import { useApi } from '../../hooks/useQueries.js';
import { useAuth } from '../../context/AuthContext.jsx';

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/certificates', label: 'Certificates', icon: Award },
  { to: '/resumes', label: 'Resumes', icon: FileText },
  { to: '/internships', label: 'Internships', icon: Briefcase },
  { to: '/projects', label: 'Projects', icon: FolderKanban },
  { to: '/events', label: 'Events', icon: CalendarDays },
  { to: '/timeline', label: 'Professional Timeline', icon: History, timeline: true },
  { to: '/links', label: 'Link Vault', icon: Link2 },
  { to: '/tools/image-to-pdf', label: 'Image to PDF', icon: FileImage },
  { to: '/settings', label: 'Settings', icon: Settings },
];

const itemCls = ({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2 text-sm min-h-[40px] transition-colors ${isActive ? 'bg-accent-soft text-accent-dark font-medium' : 'text-slate-600 hover:bg-slate-100'}`;

function TimelineTree({ onNavigate }) {
  const { data } = useApi('/timeline');
  const [openYear, setOpenYear] = useState(null);
  const byYear = {};
  (data?.items || []).forEach((i) => { const y = new Date(i.date).getFullYear(); (byYear[y] = byYear[y] || []).push(i); });
  const years = Object.keys(byYear).sort((a, b) => b - a);
  if (!years.length) return <p className="px-9 py-1 text-xs text-muted">No entries yet</p>;
  return (
    <div className="ml-4 pl-3 border-l border-line space-y-0.5 my-1">
      {years.map((y) => (
        <div key={y}>
          <button className="w-full flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded" onClick={() => setOpenYear(openYear === y ? null : y)} aria-expanded={openYear === y}>
            <ChevronRight className={`h-3 w-3 transition-transform ${openYear === y ? 'rotate-90' : ''}`} />{y}<span className="ml-auto text-muted">{byYear[y].length}</span>
          </button>
          {openYear === y && byYear[y].slice(0, 8).map((i) => (
            <Link key={i.type + i.id} to={i.path} onClick={onNavigate} className="block truncate pl-6 pr-2 py-1 text-xs text-slate-500 hover:text-accent-dark">{i.title}</Link>
          ))}
        </div>
      ))}
    </div>
  );
}

export default function Sidebar({ collapsed, onToggle, onNavigate, mobile = false }) {
  const { logout } = useAuth();
  const [treeOpen, setTreeOpen] = useState(false);
  const slim = collapsed && !mobile;
  return (
    <aside className={`h-full bg-white border-r border-line flex flex-col transition-[width] duration-200 ${slim ? 'w-[68px]' : 'w-64'}`} aria-label="Primary">
      <div className="h-16 flex items-center gap-2 px-4 border-b border-line">
        <ShieldCheck className="h-6 w-6 text-accent shrink-0" />
        {!slim && <span className="font-semibold tracking-tight">PersonalVault</span>}
      </div>
      <nav className="flex-1 overflow-y-auto p-3 space-y-0.5">
        {NAV.map((n) => (
          <div key={n.to}>
            <div className="relative group flex items-center">
              <NavLink to={n.to} end={n.end} onClick={onNavigate} className={(s) => `${itemCls(s)} flex-1 ${slim ? 'justify-center' : ''}`} aria-label={n.label}>
                <n.icon className="h-[18px] w-[18px] shrink-0" />{!slim && <span className="truncate">{n.label}</span>}
              </NavLink>
              {n.timeline && !slim && (
                <button className="btn-icon absolute right-1" aria-label="Toggle timeline years" aria-expanded={treeOpen} onClick={() => setTreeOpen((v) => !v)}>
                  <ChevronRight className={`h-4 w-4 transition-transform ${treeOpen ? 'rotate-90' : ''}`} />
                </button>
              )}
              {slim && <span className="pointer-events-none absolute left-full ml-2 z-50 whitespace-nowrap rounded-md bg-ink px-2 py-1 text-xs text-white opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity">{n.label}</span>}
            </div>
            {n.timeline && treeOpen && !slim && <TimelineTree onNavigate={onNavigate} />}
          </div>
        ))}
      </nav>
      <div className="p-3 border-t border-line space-y-1">
        <div className="relative group">
          <button onClick={logout} className={`${itemCls({ isActive: false })} w-full ${slim ? 'justify-center' : ''}`} aria-label="Logout"><LogOut className="h-[18px] w-[18px]" />{!slim && 'Logout'}</button>
          {slim && <span className="pointer-events-none absolute left-full ml-2 bottom-1 z-50 rounded-md bg-ink px-2 py-1 text-xs text-white opacity-0 group-hover:opacity-100">Logout</span>}
        </div>
        {!mobile && (
          <button onClick={onToggle} className={`${itemCls({ isActive: false })} w-full ${slim ? 'justify-center' : ''}`} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
            {collapsed ? <ChevronsRight className="h-[18px] w-[18px]" /> : <><ChevronsLeft className="h-[18px] w-[18px]" />Collapse</>}
          </button>
        )}
      </div>
    </aside>
  );
}
