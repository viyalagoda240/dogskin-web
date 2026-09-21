import { createContext, useContext, useEffect, useState } from 'react';
import { authApi, clearTokens, hasSession, setOnSessionExpired, setTokens } from '../api/client';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [state, setState] = useState({ status: 'loading', user: null, vetProfile: null, error: null });

  const loadMe = async () => {
    const r = await authApi.me();
    setState({ status: 'in', user: r.user, vetProfile: r.user.vet_profile || null, error: null });
    return r.user;
  };

  useEffect(() => {
    setOnSessionExpired(() => setState({ status: 'out', user: null, vetProfile: null, error: null }));
    if (!hasSession()) return setState({ status: 'out', user: null, vetProfile: null, error: null });
    loadMe().catch((e) => {
      if (e.code === 'NETWORK') setState({ status: 'loading', user: null, vetProfile: null, error: e });
      else { clearTokens(); setState({ status: 'out', user: null, vetProfile: null, error: null }); }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = async (email, password) => {
    const r = await authApi.login(email, password);
    if (r.user.role === 'owner') {
      throw Object.assign(new Error('This portal is for vets and admins. Dog owners should use the mobile app.'), { friendly: 'This portal is for vets and admins. Dog owners should use the mobile app.' });
    }
    setTokens(r.access_token, r.refresh_token);
    await loadMe();
  };

  const logout = async () => {
    try { await authApi.logout(); } catch { /* offline logout is fine */ }
    clearTokens();
    setState({ status: 'out', user: null, vetProfile: null, error: null });
  };

  const retry = () => {
    setState((s) => ({ ...s, error: null }));
    loadMe().catch((e) => setState((s) => ({ ...s, error: e })));
  };

  return (
    <AuthContext.Provider value={{ ...state, login, logout, refreshUser: loadMe, retry }}>
      {children}
    </AuthContext.Provider>
  );
}
