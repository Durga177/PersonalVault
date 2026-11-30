import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api, ApiError } from '../services/api.js';
import { cachedGet } from '../offline/cachedGet.js';
import { clearOfflineData, db } from '../offline/db.js';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const { user } = await cachedGet('/auth/me'); // works offline once a session exists
      setUser(user);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) setUser(null);
      else if (!(e instanceof ApiError && e.offline)) setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { refresh(); }, [refresh]);

  const login = async (email, password) => { const { user } = await api.post('/auth/login', { email, password }); setUser(user); return user; };
  const verify = async (email, otp) => { const { user } = await api.post('/auth/verify-otp', { email, otp }); setUser(user); return user; };
  const logout = async () => {
    try { await api.post('/auth/logout'); } catch { /* offline: still clear locally */ }
    const pending = await db.outbox.count();
    if (!pending) await clearOfflineData(); // keep queued work if the user has unsynced items
    setUser(null);
  };

  return <Ctx.Provider value={{ user, loading, login, verify, logout, refresh, setUser }}>{children}</Ctx.Provider>;
}
