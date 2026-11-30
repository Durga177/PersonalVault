import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { registerSW } from 'virtual:pwa-register';
import App from './App.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import { startSyncEngine } from './offline/sync.js';
import './index.css';

registerSW({ immediate: true });

// networkMode "always": queries still run offline so cachedGet() can serve the IndexedDB copy.
const queryClient = new QueryClient({
  defaultOptions: { queries: { networkMode: 'always', staleTime: 30_000, retry: (n, e) => n < 1 && !(e?.status >= 400 && e?.status < 500) && !e?.offline, refetchOnWindowFocus: false }, mutations: { networkMode: 'always' } },
});
startSyncEngine(queryClient);

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <ToastProvider>
          <AuthProvider>
            <App />
          </AuthProvider>
        </ToastProvider>
      </BrowserRouter>
    </QueryClientProvider>
  </React.StrictMode>
);
