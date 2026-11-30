import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { ShieldCheck, Github, Globe, BookOpen, Lock } from 'lucide-react';
import { api, ApiError } from '../../services/api.js';
import { Spinner } from '../../components/common/ui.jsx';
import { fmtDate, cap } from '../../utils/format.js';

function Media({ token, m, password }) {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    let u; let alive = true;
    fetch(api.sharedFileUrl(token, m.id), { headers: password ? { 'x-share-password': password } : {} }).then((r) => r.ok ? r.blob() : null).then((b) => { if (b && alive) { u = URL.createObjectURL(b); setUrl(u); } });
    return () => { alive = false; u && URL.revokeObjectURL(u); };
  }, [token, m.id, password]);
  if (!url) return <div className="aspect-video bg-slate-100 rounded-lg flex items-center justify-center"><Spinner /></div>;
  return m.mediaType === 'video' ? <video src={url} controls className="w-full rounded-lg bg-black" /> : <img src={url} alt={m.caption || 'Project media'} className="w-full rounded-lg border border-line" />;
}

const Block = ({ title, children }) => children ? <section className="mt-6"><h2 className="text-xs font-medium uppercase tracking-wide text-muted mb-1.5">{title}</h2><div className="text-sm whitespace-pre-wrap leading-relaxed">{children}</div></section> : null;

/** Public, read-only page. The backend validates the token and returns only the approved fields. */
export default function SharedProject() {
  const { token } = useParams();
  const [state, setState] = useState({ loading: true });
  const [pw, setPw] = useState('');
  const [active, setActive] = useState('');

  const load = async (password = '') => {
    setState({ loading: true });
    try {
      const data = await api.get(`/shared/${token}`, { headers: password ? { 'x-share-password': password } : {} });
      setActive(password); setState({ project: data.project });
    } catch (e) {
      setState(e instanceof ApiError && e.data.passwordRequired ? { needPassword: true, error: password ? e.message : '' } : { error: e.message });
    }
  };
  useEffect(() => { load(); }, [token]); // eslint-disable-line

  const p = state.project;
  return (
    <div className="min-h-full bg-page">
      <header className="bg-white border-b border-line"><div className="max-w-3xl mx-auto px-4 h-14 flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-accent" /><span className="font-semibold">PersonalVault</span><span className="text-xs text-muted ml-auto">Shared project · read only</span></div></header>
      <main className="max-w-3xl mx-auto px-4 py-8">
        {state.loading && <div className="flex justify-center py-20"><Spinner className="h-7 w-7" /></div>}
        {state.error && !state.needPassword && <div className="card p-8 text-center"><p className="font-medium">This link is unavailable</p><p className="text-sm text-muted mt-1">{state.error}</p></div>}
        {state.needPassword && (
          <form className="card p-6 max-w-sm mx-auto" onSubmit={(e) => { e.preventDefault(); load(pw); }}>
            <div className="flex items-center gap-2 mb-3"><Lock className="h-5 w-5 text-accent" /><h1 className="font-semibold">Password required</h1></div>
            <input type="password" className="input" autoFocus value={pw} onChange={(e) => setPw(e.target.value)} aria-label="Password" />
            {state.error && <p className="text-xs text-red-600 mt-2">{state.error}</p>}
            <button className="btn-primary w-full mt-3" disabled={!pw}>View project</button>
          </form>
        )}
        {p && (
          <article className="card p-6">
            <h1 className="text-2xl font-semibold tracking-tight">{p.title}</h1>
            {p.shortDescription && <p className="text-muted mt-1">{p.shortDescription}</p>}
            <div className="flex flex-wrap items-center gap-2 mt-3"><span className="badge-accent">{cap(p.category)}</span>{p.startDate && <span className="text-xs text-muted">{fmtDate(p.startDate, { month: 'short', year: 'numeric' })}{p.endDate ? ` – ${fmtDate(p.endDate, { month: 'short', year: 'numeric' })}` : ''}</span>}</div>
            {p.links && <div className="flex flex-wrap gap-2 mt-4">{[[p.links.github, 'GitHub', Github], [p.links.live, 'Live demo', Globe], [p.links.documentation, 'Documentation', BookOpen]].filter(([u]) => u).map(([u, l, I]) => <a key={l} className="btn-ghost !min-h-[34px] !py-1" href={u} target="_blank" rel="noopener noreferrer"><I className="h-4 w-4" />{l}</a>)}</div>}
            {p.technologies?.length > 0 && <div className="flex flex-wrap gap-1 mt-4">{p.technologies.map((t) => <span key={t} className="badge">{t}</span>)}</div>}
            <Block title="Overview">{p.description}</Block><Block title="Problem statement">{p.problemStatement}</Block><Block title="Objective">{p.objective}</Block><Block title="Contribution">{p.contribution}</Block>
            {p.media?.length > 0 && <section className="mt-6 grid sm:grid-cols-2 gap-3">{p.media.map((m) => <Media key={m.id} token={token} m={m} password={active} />)}</section>}
          </article>
        )}
      </main>
    </div>
  );
}
