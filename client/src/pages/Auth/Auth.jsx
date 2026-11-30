import { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { api } from '../../services/api.js';
import { Field, Spinner } from '../../components/common/ui.jsx';

const pw = z.string().min(8, 'At least 8 characters').regex(/[A-Za-z]/, 'Include a letter').regex(/\d/, 'Include a number');
const email = z.string().trim().toLowerCase().email('Enter a valid email');

function Shell({ title, subtitle, children, footer }) {
  return (
    <div className="min-h-full flex items-center justify-center px-4 py-10 bg-page">
      <div className="w-full max-w-sm">
        <div className="flex items-center justify-center gap-2 mb-6"><ShieldCheck className="h-7 w-7 text-accent" /><span className="text-xl font-semibold tracking-tight">PersonalVault</span></div>
        <div className="card p-6">
          <h1 className="text-lg font-semibold">{title}</h1>
          {subtitle && <p className="text-sm text-muted mt-1 mb-4">{subtitle}</p>}
          {children}
        </div>
        <p className="text-sm text-muted text-center mt-4">{footer}</p>
      </div>
    </div>
  );
}

function useAuthForm(schema, onValid) {
  const f = useForm({ resolver: zodResolver(schema) });
  const [error, setError] = useState('');
  const submit = f.handleSubmit(async (v) => { setError(''); try { await onValid(v); } catch (e) { setError(e.message); } });
  return { ...f, error, submit };
}
const Submit = ({ busy, children }) => <button className="btn-primary w-full mt-2" disabled={busy}>{busy && <Spinner className="h-4 w-4 text-white" />}{children}</button>;
const Err = ({ msg }) => msg ? <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2" role="alert">{msg}</p> : null;

export function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const f = useAuthForm(z.object({ email, password: z.string().min(1, 'Enter your password') }), async (v) => {
    try { await login(v.email, v.password); nav(loc.state?.from || '/', { replace: true }); }
    catch (e) { if (e.data?.code === 'EMAIL_NOT_VERIFIED') nav('/verify', { state: { email: v.email, resend: true } }); else throw e; }
  });
  return (
    <Shell title="Welcome back" subtitle="Log in to your vault." footer={<>New here? <Link className="text-accent-dark font-medium" to="/register">Create an account</Link></>}>
      <form onSubmit={f.submit} className="space-y-3" noValidate>
        <Err msg={f.error} />
        <Field label="Email" error={f.formState.errors.email?.message}><input className="input" type="email" autoComplete="email" {...f.register('email')} /></Field>
        <Field label="Password" error={f.formState.errors.password?.message}><input className="input" type="password" autoComplete="current-password" {...f.register('password')} /></Field>
        <div className="text-right"><Link to="/forgot-password" className="text-xs text-accent-dark">Forgot password?</Link></div>
        <Submit busy={f.formState.isSubmitting}>Log in</Submit>
      </form>
    </Shell>
  );
}

export function Register() {
  const nav = useNavigate();
  const f = useAuthForm(z.object({ name: z.string().trim().min(2, 'Enter your full name'), email, password: pw, confirmPassword: z.string() }).refine((d) => d.password === d.confirmPassword, { message: 'Passwords do not match', path: ['confirmPassword'] }), async (v) => {
    await api.post('/auth/register', v);
    nav('/verify', { state: { email: v.email } });
  });
  const e = f.formState.errors;
  return (
    <Shell title="Create your vault" subtitle="We will email you a 6-digit code to verify your address." footer={<>Already registered? <Link className="text-accent-dark font-medium" to="/login">Log in</Link></>}>
      <form onSubmit={f.submit} className="space-y-3" noValidate>
        <Err msg={f.error} />
        <Field label="Full name" error={e.name?.message}><input className="input" autoComplete="name" {...f.register('name')} /></Field>
        <Field label="Email" error={e.email?.message}><input className="input" type="email" autoComplete="email" {...f.register('email')} /></Field>
        <Field label="Password" error={e.password?.message} hint="8+ characters with a letter and a number"><input className="input" type="password" autoComplete="new-password" {...f.register('password')} /></Field>
        <Field label="Confirm password" error={e.confirmPassword?.message}><input className="input" type="password" autoComplete="new-password" {...f.register('confirmPassword')} /></Field>
        <Submit busy={f.formState.isSubmitting}>Send verification code</Submit>
      </form>
    </Shell>
  );
}

export function VerifyOtp() {
  const { verify } = useAuth();
  const nav = useNavigate();
  const { state } = useLocation();
  const addr = state?.email || '';
  const [cool, setCool] = useState(0);
  const [info, setInfo] = useState('');
  useEffect(() => { if (state?.resend && addr) resend(); }, []); // eslint-disable-line
  useEffect(() => { if (cool <= 0) return; const t = setTimeout(() => setCool(cool - 1), 1000); return () => clearTimeout(t); }, [cool]);
  const f = useAuthForm(z.object({ otp: z.string().regex(/^\d{6}$/, 'Enter the 6-digit code') }), async (v) => { await verify(addr, v.otp); nav('/', { replace: true }); });
  async function resend() { setInfo(''); try { await api.post('/auth/resend-otp', { email: addr }); setInfo('A new code was sent.'); setCool(60); } catch (e) { setInfo(e.message); } }
  if (!addr) return <Shell title="Verify email" footer={<Link className="text-accent-dark" to="/register">Start again</Link>}><p className="text-sm text-muted">No email to verify. Please register first.</p></Shell>;
  return (
    <Shell title="Check your email" subtitle={`Enter the 6-digit code sent to ${addr}. It expires in 5 minutes.`} footer={<Link className="text-accent-dark" to="/login">Back to login</Link>}>
      <form onSubmit={f.submit} className="space-y-3" noValidate>
        <Err msg={f.error} />{info && <p className="text-sm text-slate-600">{info}</p>}
        <Field label="Verification code" error={f.formState.errors.otp?.message}><input className="input text-center tracking-[0.5em] text-lg" inputMode="numeric" maxLength={6} autoComplete="one-time-code" {...f.register('otp')} /></Field>
        <Submit busy={f.formState.isSubmitting}>Verify & continue</Submit>
        <button type="button" className="btn-ghost w-full" disabled={cool > 0} onClick={resend}>{cool > 0 ? `Resend in ${cool}s` : 'Resend code'}</button>
      </form>
    </Shell>
  );
}

export function ForgotPassword() {
  const nav = useNavigate();
  const f = useAuthForm(z.object({ email }), async (v) => { await api.post('/auth/forgot-password', v); nav('/reset-password', { state: { email: v.email } }); });
  return (
    <Shell title="Reset password" subtitle="We will email you a code if the account exists." footer={<Link className="text-accent-dark" to="/login">Back to login</Link>}>
      <form onSubmit={f.submit} className="space-y-3" noValidate><Err msg={f.error} />
        <Field label="Email" error={f.formState.errors.email?.message}><input className="input" type="email" {...f.register('email')} /></Field>
        <Submit busy={f.formState.isSubmitting}>Send code</Submit>
      </form>
    </Shell>
  );
}

export function ResetPassword() {
  const nav = useNavigate();
  const { state } = useLocation();
  const f = useAuthForm(z.object({ email, otp: z.string().regex(/^\d{6}$/, 'Enter the 6-digit code'), password: pw }), async (v) => { await api.post('/auth/reset-password', v); nav('/login', { replace: true }); });
  const e = f.formState.errors;
  return (
    <Shell title="Choose a new password" footer={<Link className="text-accent-dark" to="/login">Back to login</Link>}>
      <form onSubmit={f.submit} className="space-y-3" noValidate><Err msg={f.error} />
        <Field label="Email" error={e.email?.message}><input className="input" type="email" defaultValue={state?.email} {...f.register('email')} /></Field>
        <Field label="Code" error={e.otp?.message}><input className="input" inputMode="numeric" maxLength={6} {...f.register('otp')} /></Field>
        <Field label="New password" error={e.password?.message}><input className="input" type="password" autoComplete="new-password" {...f.register('password')} /></Field>
        <Submit busy={f.formState.isSubmitting}>Update password</Submit>
      </form>
    </Shell>
  );
}
