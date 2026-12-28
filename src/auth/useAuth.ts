import { useContext } from 'react';
import { AuthContext } from './AuthContext';

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}

/** True for a manager login. Safe outside a provider (then false). */
export function useIsManager(): boolean {
  return useContext(AuthContext)?.user?.role === 'manager';
}
