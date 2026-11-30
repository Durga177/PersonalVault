import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { X, Loader2, Inbox } from 'lucide-react';

export const Spinner = ({ className = '' }) => <Loader2 className={`h-5 w-5 animate-spin text-muted ${className}`} aria-label="Loading" />;

export const PageLoader = () => <div className="flex justify-center py-20"><Spinner className="h-7 w-7" /></div>;

export function PageHeader({ title, description, children }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
      <div>
        <h1 className="page-title">{title}</h1>
        {description && <p className="text-sm text-muted mt-1 max-w-2xl">{description}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title, text, action }) {
  return (
    <div className="card flex flex-col items-center text-center px-6 py-12">
      <div className="h-11 w-11 rounded-full bg-accent-soft text-accent flex items-center justify-center mb-3"><Icon className="h-5 w-5" /></div>
      <h3 className="font-medium">{title}</h3>
      {text && <p className="text-sm text-muted mt-1 max-w-sm">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ error, retry }) {
  return (
    <div className="card p-6 text-center">
      <p className="text-sm text-red-600">{error?.message || 'Something went wrong'}</p>
      {retry && <button className="btn-ghost mt-3" onClick={retry}>Try again</button>}
    </div>
  );
}

export function Modal({ title, onClose, children, wide = false, footer }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [onClose]);
  return (
    <motion.div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-ink/40 p-0 sm:p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <motion.div role="dialog" aria-modal="true" aria-label={title} initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.18 }}
        className={`bg-white w-full ${wide ? 'sm:max-w-3xl' : 'sm:max-w-xl'} max-h-[92vh] flex flex-col rounded-t-2xl sm:rounded-xl border border-line shadow-xl`}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-line">
          <h2 className="font-semibold truncate pr-2">{title}</h2>
          <button className="btn-icon" onClick={onClose} aria-label="Close"><X className="h-5 w-5" /></button>
        </div>
        <div className="overflow-y-auto px-5 py-4 flex-1">{children}</div>
        {footer && <div className="px-5 py-3 border-t border-line flex flex-wrap justify-end gap-2">{footer}</div>}
      </motion.div>
    </motion.div>
  );
}

export function ConfirmDialog({ title = 'Are you sure?', message, confirmLabel = 'Delete', onConfirm, onClose, busy }) {
  return (
    <Modal title={title} onClose={onClose} footer={<>
      <button className="btn-ghost" onClick={onClose}>Cancel</button>
      <button className="btn-danger" disabled={busy} onClick={onConfirm}>{busy && <Spinner className="text-white h-4 w-4" />}{confirmLabel}</button>
    </>}>
      <p className="text-sm text-slate-600">{message}</p>
    </Modal>
  );
}

export const Field = ({ label, error, children, hint }) => (
  <div>
    {label && <label className="label">{label}</label>}
    {children}
    {hint && !error && <p className="text-xs text-muted mt-1">{hint}</p>}
    {error && <p className="text-xs text-red-600 mt-1" role="alert">{error}</p>}
  </div>
);
