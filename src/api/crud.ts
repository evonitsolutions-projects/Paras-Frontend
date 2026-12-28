import { ApiError, apiDelete, apiGet, apiPost, apiPut } from './http';

/**
 * REST resource helper for the simple master tables:
 *   GET base -> T[]   GET base/:id -> T   POST base (201) -> T   PUT base/:id -> T   DELETE base/:id (204)
 * `map` normalises one backend row (numbers stay numbers, missing strings become '').
 * `getVia: 'list'` is for resources without a GET /:id route (departments, positions): get() picks from the list
 * and rejects with a 404 ApiError when the id is missing.
 */
export interface CrudApi<T extends { id: number }, I> {
  list(): Promise<T[]>;
  get(id: number): Promise<T>;
  create(input: I): Promise<T>;
  update(id: number, input: I): Promise<T>;
  remove(id: number): Promise<void>;
}

export interface CrudOptions<T> {
  map?: (raw: unknown) => T;
  getVia?: 'route' | 'list';
  /** Shown when get() finds nothing (getVia 'list'). */
  entity?: string;
}

export function crudApi<T extends { id: number }, I>(base: string, opts: CrudOptions<T> = {}): CrudApi<T, I> {
  const map = opts.map ?? ((raw: unknown) => raw as T);
  const list = async () => (await apiGet<unknown[]>(base)).map(map);
  return {
    list,
    async get(id) {
      if (opts.getVia === 'list') {
        const row = (await list()).find((r) => r.id === id);
        if (!row) throw new ApiError(404, 'NOT_FOUND', `${opts.entity ?? 'Record'} not found`);
        return row;
      }
      return map(await apiGet<unknown>(`${base}/${id}`));
    },
    create: async (input) => map(await apiPost<unknown>(base, input)),
    update: async (id, input) => map(await apiPut<unknown>(`${base}/${id}`, input)),
    remove: (id) => apiDelete(`${base}/${id}`),
  };
}

// ---- small mapping helpers (backend money/number columns are varchar in MySQL; the API should send numbers) ----

export const str = (v: unknown): string => (v === null || v === undefined ? '' : String(v));
export const num = (v: unknown): number => {
  const n = typeof v === 'number' ? v : Number(String(v ?? '').trim() || 0);
  return Number.isFinite(n) ? n : 0;
};
export type Raw = Record<string, unknown>;

/** addedBy / updatedBy / updatedAt of the shared records (cities, customers, materials); left out when blank. */
export const stampOf = (r: Raw) => ({
  ...(str(r.addedBy) ? { addedBy: str(r.addedBy) } : {}),
  ...(str(r.updatedBy) ? { updatedBy: str(r.updatedBy), updatedAt: str(r.updatedAt) } : {}),
});
