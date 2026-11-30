import { apiGet, apiPost } from './http';

/** The logged-in admin as returned by the backend (`username` mirrors `email`). */
export interface AuthUser { id: number; email: string; username: string }

export const authApi = {
  /** POST /auth/login. Rejects with ApiError 401 (INVALID_CREDENTIALS) on a bad email/password. */
  login: async (email: string, password: string): Promise<AuthUser> =>
    (await apiPost<{ user: AuthUser }>('/auth/login', { email, password })).user,
  /** GET /auth/me. Rejects with ApiError 401 when there is no valid session cookie. */
  me: async (): Promise<AuthUser> => (await apiGet<{ user: AuthUser }>('/auth/me')).user,
  /** POST /auth/logout (clears the cookie). */
  logout: async (): Promise<void> => { await apiPost('/auth/logout'); },
};
