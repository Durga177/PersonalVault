import { useEffect, useState } from 'react';
import { Outlet, NavLink, Link, useLocation } from 'react-router-dom';
import { Menu, X, Plus, LayoutDashboard, Award, FolderKanban, Download, Award as AwardIcon, Briefcase, CalendarDays, FileText, Link2, MoreHorizontal } from 'lucide-react';
import Sidebar from '../sidebar/Sidebar.jsx';
import SyncBadge from './SyncBadge.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useInstallPrompt } from '../../hooks/useInstallPrompt.js';

export const QUICK_ACTIONS = [
  { label: 'Add Certificate', to: '/certificates?new=1', icon: AwardIcon },
  { label: 'Add Internship', to: '/internships?new=1', icon: Briefcase },
  { label: 'Add Project', to: '/projects?new=1', icon: FolderKanban },
  { label: 'Add Event', to: '/events?new=1', icon: CalendarDays },
  { label: 'Upload Resume', to: '/resumes?new=1', icon: FileText },
  { label: 'Save Link', to: '/links?new=1', icon: Link2 },
];

export default function Layout() {
  const { user } = useAuth();
  const loc = useLocation();
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('pv-collapsed') === '1');
  const [drawer, setDrawer] = useState(false);
  const [sheet, setSheet] = useState(false);
  const { canInstall, install } = useInstallPrompt();
  useEffect(() => { setDrawer(false); setSheet(false); }, [loc.pathname]);
  const toggle = () => setCollapsed((c) => { localStorage.setItem('pv-collapsed', c ? '0' : '1'); return !c; });
  const bn = ({ isActive }) => `flex flex-col items-center justify-center gap-0.5 flex-1 py-2 text-[11px] ${isActive ? 'text-accent' : 'text-muted'}`;

  return (
    <div className="h-full flex bg-page">
      <div className="hidden md:block shrink-0"><Sidebar collapsed={collapsed} onToggle={toggle} /></div>

      {drawer && (
        <div className="md:hidden fixed inset-0 z-40 flex">
          <div className="w-72 max-w-[85%] h-full"><Sidebar mobile onNavigate={() => setDrawer(false)} /></div>
          <button className="flex-1 bg-ink/40" aria-label="Close menu" onClick={() => setDrawer(false)} />
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-14 md:h-16 shrink-0 bg-white/90 backdrop-blur border-b border-line flex items-center gap-3 px-4 md:px-8">
          <button className="btn-icon md:hidden" aria-label="Open menu" onClick={() => setDrawer(true)}><Menu className="h-5 w-5" /></button>
          <span className="md:hidden font-semibold">PersonalVault</span>
          <div className="ml-auto flex items-center gap-3">
            {canInstall && <button className="btn-ghost !min-h-[34px] !py-1 hidden sm:inline-flex" onClick={install}><Download className="h-4 w-4" />Install app</button>}
            <SyncBadge />
            <Link to="/settings" className="h-8 w-8 rounded-full bg-accent text-white text-sm font-semibold flex items-center justify-center" aria-label="Profile and settings">{user?.name?.[0]?.toUpperCase() || 'U'}</Link>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto pb-24 md:pb-10">
          <div className="max-w-6xl mx-auto px-4 md:px-8 py-6"><Outlet /></div>
        </main>

        {/* Mobile: compact bottom navigation with a clearly accessible quick-add action */}
        <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-line flex items-end pb-[env(safe-area-inset-bottom)]" aria-label="Quick navigation">
          <NavLink to="/" end className={bn}><LayoutDashboard className="h-5 w-5" />Home</NavLink>
          <NavLink to="/certificates" className={bn}><Award className="h-5 w-5" />Certificates</NavLink>
          <div className="flex-1 flex justify-center">
            <button className="-mt-5 h-14 w-14 rounded-full bg-accent text-white shadow-lg flex items-center justify-center" aria-label="Quick add" onClick={() => setSheet(true)}><Plus className="h-6 w-6" /></button>
          </div>
          <NavLink to="/projects" className={bn}><FolderKanban className="h-5 w-5" />Projects</NavLink>
          <button className={bn({ isActive: false })} onClick={() => setDrawer(true)}><MoreHorizontal className="h-5 w-5" />More</button>
        </nav>

        {sheet && (
          <div className="md:hidden fixed inset-0 z-40 flex flex-col justify-end bg-ink/40" onClick={() => setSheet(false)}>
            <div className="bg-white rounded-t-2xl p-4 pb-8" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-3"><h2 className="font-semibold">Quick add</h2><button className="btn-icon" onClick={() => setSheet(false)} aria-label="Close"><X className="h-5 w-5" /></button></div>
              <div className="grid grid-cols-2 gap-2">
                {QUICK_ACTIONS.map((a) => <Link key={a.to} to={a.to} className="btn-ghost justify-start"><a.icon className="h-4 w-4 text-accent" />{a.label}</Link>)}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
