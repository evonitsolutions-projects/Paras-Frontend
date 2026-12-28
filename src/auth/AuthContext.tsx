import { createContext, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { authApi, type AuthUser } from '../api/auth';
import { ApiError, isApiError, onUnauthorized } from '../api/http';
import { notify } from '../utils/notify';

export type { AuthUser };

/** 'loading' while GET /auth/me is in flight on app start. */
export type AuthStatus = 'loading' | 'authenticated' | 'anonymous';

export interface AuthContextValue {
  status: AuthStatus;
  isAuthenticated: boolean;
  user: AuthUser | null;
  /** Resolves true on success, false on wrong email/password (401); rejects with ApiError on other failures. */
  login: (email: string, password: string) => Promise<boolean>;
  /** Clears the session cookie (best effort) and the local user. */
  logout: () => Promise<void>;
}

export const SESSION_EXPIRED_MESSAGE = 'Your session has expired. Please log in again.';

export const NOT_ADMIN_MESSAGE = 'This account cannot use the admin website.';

/** The website is for admins and managers; trip assigner and driver logins are refused. */
const canUseWebsite = (u: AuthUser) => !u.role || u.role === 'admin' || u.role === 'manager';

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

/** The session lives in the backend's httpOnly cookie; this provider only mirrors who is logged in. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [status, setStatus] = useState<AuthStatus>('loading');
  const userRef = useRef<AuthUser | null>(null);
  userRef.current = user;

  useEffect(() => {
    let alive = true;
    authApi.me().then(
      (u) => { if (alive) { setUser(canUseWebsite(u) ? u : null); setStatus(canUseWebsite(u) ? 'authenticated' : 'anonymous'); } },
      () => { if (alive) { setUser(null); setStatus('anonymous'); } },
    );
    return () => { alive = false; };
  }, []);

  // Any 401 from a data call means the cookie expired or was revoked: drop the user so ProtectedRoute redirects.
  useEffect(() => onUnauthorized(() => {
    if (userRef.current) notify.error(SESSION_EXPIRED_MESSAGE);
    setUser(null);
    setStatus('anonymous');
  }), []);

  const login = useCallback(async (email: string, password: string) => {
    try {
      const u = await authApi.login(email, password);
      if (!canUseWebsite(u)) {
        await authApi.logout().catch(() => undefined);
        throw new ApiError(403, 'ROLE_NOT_ALLOWED', NOT_ADMIN_MESSAGE);
      }
      setUser(u);
      setStatus('authenticated');
      return true;
    } catch (e) {
      if (isApiError(e, 401)) return false;
      throw e;
    }
  }, []);

  const logout = useCallback(async () => {
    try { await authApi.logout(); } catch { /* the local session is cleared regardless */ }
    setUser(null);
    setStatus('anonymous');
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ status, isAuthenticated: status === 'authenticated', user, login, logout }),
    [status, user, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
