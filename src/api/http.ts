import axios, { AxiosError, type AxiosRequestConfig } from 'axios';

/**
 * The one HTTP client of the app. Every `src/api/<module>.ts` calls the backend through `http` (or the
 * typed helpers below); nothing else in src uses fetch/axios directly.
 *
 * - baseURL comes from VITE_API_URL (e.g. http://localhost:4000/api); paths are relative: `http.get('/members')`.
 * - `withCredentials` sends the httpOnly `prl_token` cookie set by POST /auth/login.
 * - Every failure is rejected as an `ApiError` (status, code, message, details, fieldErrors), so pages can keep
 *   `notify.error(e instanceof Error ? e.message : '...')` and show the backend's message.
 * - A 401 from any request except the login/me/logout calls fires the unauthorized listeners (AuthContext clears
 *   the user, ProtectedRoute redirects to /login).
 */
export const API_URL: string = import.meta.env.VITE_API_URL ?? '/api';

export const http = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: { Accept: 'application/json' },
});

export interface FieldIssue { path: string; message: string }

/** Field name (without the `body.`/`query.`/`params.` prefix) -> first message, from a 422 response. */
export type FieldErrors = Record<string, string>;

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;
  readonly fieldErrors: FieldErrors;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.fieldErrors = toFieldErrors(details);
  }
}

export const NETWORK_ERROR_MESSAGE = 'Could not reach the server. Please check your connection and try again.';

const stripPart = (path: string) => path.replace(/^(body|query|params)\./, '');

function toFieldErrors(details: unknown): FieldErrors {
  const out: FieldErrors = {};
  if (!Array.isArray(details)) return out;
  for (const d of details as Partial<FieldIssue>[]) {
    if (typeof d?.path === 'string' && typeof d.message === 'string') {
      const key = stripPart(d.path);
      if (!(key in out)) out[key] = d.message;
    }
  }
  return out;
}

interface ErrorBody { error?: { code?: string; message?: string; details?: unknown } }

/** Converts anything axios throws into an ApiError. 422 messages name the failing fields ("name: Required"). */
export function toApiError(err: unknown): ApiError {
  if (err instanceof ApiError) return err;
  if (axios.isAxiosError(err)) {
    const res = (err as AxiosError<ErrorBody>).response;
    if (!res) return new ApiError(0, 'NETWORK_ERROR', NETWORK_ERROR_MESSAGE);
    const body = res.data?.error;
    const code = body?.code ?? `HTTP_${res.status}`;
    let message = body?.message ?? `Request failed (${res.status})`;
    const e = new ApiError(res.status, code, message, body?.details);
    const fields = Object.entries(e.fieldErrors);
    if (res.status === 422 && fields.length > 0) {
      message = fields.map(([k, m]) => `${k}: ${m}`).join(', ');
      return new ApiError(res.status, code, message, body?.details);
    }
    return e;
  }
  return new ApiError(0, 'UNKNOWN', err instanceof Error ? err.message : 'Unexpected error');
}

/** Message to show for any caught error (ApiError message or fallback). */
export const errorMessage = (err: unknown, fallback = 'Something went wrong'): string =>
  err instanceof Error && err.message ? err.message : fallback;

export const isApiError = (err: unknown, status?: number): err is ApiError =>
  err instanceof ApiError && (status === undefined || err.status === status);

// ---- 401 handling -----------------------------------------------------------------------------------------

type Listener = () => void;
const listeners = new Set<Listener>();

/** Subscribe to "the session is gone" (a 401 outside the auth endpoints). Returns the unsubscribe function. */
export function onUnauthorized(fn: Listener): () => void {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

const AUTH_PATHS = ['/auth/login', '/auth/me', '/auth/logout'];
const isAuthCall = (url = '') => AUTH_PATHS.some((p) => url.endsWith(p));

http.interceptors.response.use(
  (res) => res,
  (err: unknown) => {
    const apiErr = toApiError(err);
    const url = axios.isAxiosError(err) ? err.config?.url : undefined;
    if (apiErr.status === 401 && !isAuthCall(url)) listeners.forEach((fn) => fn());
    return Promise.reject(apiErr);
  },
);

// ---- typed helpers ----------------------------------------------------------------------------------------

export async function apiGet<T>(url: string, params?: AxiosRequestConfig['params']): Promise<T> {
  return (await http.get<T>(url, { params })).data;
}
export async function apiPost<T>(url: string, body?: unknown): Promise<T> {
  return (await http.post<T>(url, body)).data;
}
export async function apiPut<T>(url: string, body?: unknown): Promise<T> {
  return (await http.put<T>(url, body)).data;
}
export async function apiDelete(url: string): Promise<void> {
  await http.delete(url);
}

/** Backend paged list shape: GET ...?page=&limit=&sort=&dir=&search= */
export interface Paged<T> { rows: T[]; total: number; page: number; limit: number }
