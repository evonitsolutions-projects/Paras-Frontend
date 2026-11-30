/**
 * Shared HTTP mock for tests: axios-mock-adapter bound to the app's `http` instance (src/api/http.ts).
 *
 * The adapter is installed once per test file by `_test_/setup.ts` and reset after every test, so each test
 * starts with NO routes and an empty history. Any request without a registered route answers a bare 404
 * (ApiError 'Request failed (404)'). The MOST RECENT matching registration wins, so a test can override one
 * route of a broader fake (e.g. `mockMasters()` then `api.fail('delete', '/members/8', 409, '...')`).
 *
 * Usage:
 *   import { api } from '../helpers/mockApi';
 *   api.get('/members', [{ id: 1, name: 'A' }]);                 // 200 with body
 *   api.post('/members', { id: 9 }, 201);                         // status
 *   api.get('/members/9', { error: { code: 'NOT_FOUND', message: 'Member not found' } }, 404);
 *   api.fail('delete', '/cities/3', 409, 'Place is in use');     // backend error envelope
 *   api.get(/\/groups\/\d+$/, (req) => [200, { ... }]);           // regex URL + function reply
 *   const res = api.resource('/members', rows);                    // stateful CRUD fake (list/get/post/put/delete)
 *   api.login();                                                   // GET /auth/me -> admin user
 *   expect(api.last('post', '/members')?.body).toEqual({...});    // assert payloads
 *   expect(api.calls('get', '/parcels')[0].params).toEqual({ page: 1, ... });
 *   api.pending('/members')                                        // never resolves (loading states)
 */
import MockAdapter from 'axios-mock-adapter';
import type { AxiosRequestConfig } from 'axios';
import { http } from '../../src/api/http';

export type Method = 'get' | 'post' | 'put' | 'patch' | 'delete';
type Url = string | RegExp;
export interface MockRequest {
  method: Method;
  url: string;
  params: Record<string, unknown>;
  /** Parsed JSON body (FormData is passed through as is). */
  body: unknown;
  config: AxiosRequestConfig;
}
export type ReplyFn = (req: MockRequest) => [number, unknown?] | Promise<[number, unknown?]>;
/** A JSON body (sent with the given status) or a function computing [status, body] from the request. */
type Reply = ReplyFn | string | number | boolean | null | undefined | object;

export const mock = new MockAdapter(http);

const parseBody = (data: unknown): unknown => {
  if (typeof data !== 'string') return data;
  try { return JSON.parse(data); } catch { return data; }
};

const toReq = (config: AxiosRequestConfig): MockRequest => ({
  method: (config.method ?? 'get').toLowerCase() as Method,
  url: config.url ?? '',
  params: (config.params ?? {}) as Record<string, unknown>,
  body: parseBody(config.data),
  config,
});

const handler = (m: Method) => {
  switch (m) {
    case 'get': return mock.onGet.bind(mock);
    case 'post': return mock.onPost.bind(mock);
    case 'put': return mock.onPut.bind(mock);
    case 'patch': return mock.onPatch.bind(mock);
    case 'delete': return mock.onDelete.bind(mock);
  }
};

function register(method: Method, url: Url, reply: Reply, status = 200) {
  newestFirst(() => handler(method)(url).reply(async (config) => {
    if (typeof reply === 'function') return (reply as ReplyFn)(toReq(config));
    return [status, reply];
  }));
}

/**
 * axios-mock-adapter uses the first matching handler; move each newly added one to the front so later
 * registrations override earlier, broader ones. (v2 keeps one flat `handlers` array.)
 */
function newestFirst(add: () => void) {
  const list = (mock as unknown as { handlers: unknown[] }).handlers;
  const before = list.length;
  add();
  if (list.length > before) list.unshift(list.pop());
}

const idOf = (url: string) => Number(url.split('/').filter(Boolean).pop());
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const api = {
  mock,
  get: (url: Url, reply: Reply, status?: number) => { register('get', url, reply, status); },
  post: (url: Url, reply: Reply = {}, status?: number) => { register('post', url, reply, status); },
  put: (url: Url, reply: Reply = {}, status?: number) => { register('put', url, reply, status); },
  patch: (url: Url, reply: Reply = {}, status?: number) => { register('patch', url, reply, status); },
  delete: (url: Url, reply: Reply = undefined, status = 204) => { register('delete', url, reply, status); },

  /** Backend error envelope reply: `{ error: { code, message, details } }`. */
  fail(method: Method, url: Url, status: number, message: string, details?: unknown, code = codeFor(status)) {
    register(method, url, { error: { code, message, details } }, status);
  },
  /** A request that never settles (for asserting loading states). */
  pending(url: Url, method: Method = 'get') {
    newestFirst(() => handler(method)(url).reply(() => new Promise(() => {})));
  },
  /** Simulates a dropped connection. */
  networkError(url: Url, method: Method = 'get') {
    newestFirst(() => handler(method)(url).networkError());
  },

  /** GET /auth/me answers with a logged-in admin (call before rendering anything behind ProtectedRoute). */
  login(user = { id: 1, email: 'admin@example.test', username: 'admin@example.test' }) {
    register('get', '/auth/me', { user });
    register('post', '/auth/logout', undefined, 204);
    return user;
  },

  /**
   * Stateful CRUD fake at `base`: GET base, GET base/:id, POST base (201, assigns id), PUT base/:id, DELETE base/:id.
   * `build` maps the request body to a stored row (default: spread). Returns the live rows array for assertions.
   */
  resource<T extends { id: number }>(base: string, seed: T[], build: (body: Record<string, unknown>, id: number, prev?: T) => T = (b, id) => ({ ...b, id }) as T) {
    const state = { rows: structuredClone(seed) };
    const one = new RegExp(`^${escape(base)}/\\d+$`);
    const notFound: [number, unknown] = [404, { error: { code: 'NOT_FOUND', message: 'Not found' } }];
    newestFirst(() => mock.onGet(base).reply(() => [200, structuredClone(state.rows)]));
    newestFirst(() => mock.onGet(one).reply((c) => {
      const row = state.rows.find((r) => r.id === idOf(c.url ?? ''));
      return row ? [200, structuredClone(row)] : notFound;
    }));
    newestFirst(() => mock.onPost(base).reply((c) => {
      const id = Math.max(0, ...state.rows.map((r) => r.id)) + 1;
      const row = build(parseBody(c.data) as Record<string, unknown>, id);
      state.rows.push(row);
      return [201, row];
    }));
    newestFirst(() => mock.onPut(one).reply((c) => {
      const id = idOf(c.url ?? '');
      const prev = state.rows.find((r) => r.id === id);
      if (!prev) return notFound;
      const row = build(parseBody(c.data) as Record<string, unknown>, id, prev);
      state.rows = state.rows.map((r) => (r.id === id ? row : r));
      return [200, row];
    }));
    newestFirst(() => mock.onDelete(one).reply((c) => {
      const id = idOf(c.url ?? '');
      if (!state.rows.some((r) => r.id === id)) return notFound;
      state.rows = state.rows.filter((r) => r.id !== id);
      return [204];
    }));
    return state;
  },

  /** Every request made so far, optionally filtered by method and exact url (or regex). */
  calls(method?: Method, url?: Url): MockRequest[] {
    // axios-mock-adapter v2: `history` is one array of request configs (in order), with per-verb getters.
    const all = (mock.history as unknown as AxiosRequestConfig[]).map(toReq);
    return all.filter((r) => (!method || r.method === method) && (!url || (typeof url === 'string' ? r.url === url : url.test(r.url))));
  },
  last(method?: Method, url?: Url): MockRequest | undefined {
    const list = api.calls(method, url);
    return list[list.length - 1];
  },

  reset() {
    mock.reset();
  },
};

function codeFor(status: number): string {
  return ({ 400: 'BAD_REQUEST', 401: 'UNAUTHORIZED', 403: 'FORBIDDEN', 404: 'NOT_FOUND', 409: 'CONFLICT', 413: 'PAYLOAD_TOO_LARGE', 422: 'VALIDATION_ERROR' } as Record<number, string>)[status] ?? 'INTERNAL';
}

