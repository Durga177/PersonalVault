import { useEffect, useState } from 'react';

// Captures the browser's PWA install prompt (Chromium-based browsers; Safari uses Share > Add to Home Screen).
export function useInstallPrompt() {
  const [evt, setEvt] = useState(window.__pvInstallEvent || null);
  useEffect(() => {
    const h = (e) => { e.preventDefault(); window.__pvInstallEvent = e; setEvt(e); };
    const done = () => { window.__pvInstallEvent = null; setEvt(null); };
    window.addEventListener('beforeinstallprompt', h);
    window.addEventListener('appinstalled', done);
    return () => { window.removeEventListener('beforeinstallprompt', h); window.removeEventListener('appinstalled', done); };
  }, []);
  return { canInstall: !!evt, install: async () => { if (!evt) return; evt.prompt(); await evt.userChoice; window.__pvInstallEvent = null; setEvt(null); } };
}
