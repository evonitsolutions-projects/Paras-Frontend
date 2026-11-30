import { useCallback, useEffect, useMemo, useRef, useState, type DependencyList } from 'react';
import type { SortingState } from '@tanstack/react-table';
import type { ServerPaging } from './DataTable';

/** Query sent to a paged backend list (`GET ...?page=&limit=&sort=&dir=&search=`). Empty sort/search are omitted. */
export interface ServerQuery {
  page: number;
  limit: number;
  sort?: string;
  dir?: 'asc' | 'desc';
  search?: string;
}

export interface ServerPage<T> { rows: T[]; total: number }

export interface ServerTableOptions {
  pageSize?: number;
  /** Initial sort, e.g. [{ id: 'id', desc: true }]. */
  sort?: SortingState;
  /** Search debounce in ms (default 300). */
  debounceMs?: number;
}

export interface ServerTable<T> {
  rows: T[];
  total: number;
  loading: boolean;
  /** Rejection of the last load (ApiError for API calls), or null. */
  error: Error | null;
  /** The query of the current (last requested) page. */
  query: ServerQuery;
  /** Re-fetch the current page (e.g. after a delete). */
  reload: () => void;
  /** Set the search text from an input outside the table (debounced like the built-in box). */
  setSearch: (text: string) => void;
  /** Pass as `<DataTable server={t.server} data={t.rows} loading={t.loading} />`. */
  server: ServerPaging;
}

/**
 * State + fetching for a server-side DataTable: controlled page/pageSize/sort/search, debounced search, stale
 * responses ignored. Changing search, sort, page size or any of `deps` (e.g. a date filter) goes back to page 1.
 *
 *   const t = useServerTable((q) => parcelsApi.page({ ...q, from, to }), { pageSize: 25, sort: [{ id: 'id', desc: true }] }, [from, to]);
 *   <DataTable columns={columns} data={t.rows} loading={t.loading} server={t.server} />
 */
export function useServerTable<T>(fetchPage: (q: ServerQuery) => Promise<ServerPage<T>>, opts: ServerTableOptions = {}, deps: DependencyList = []): ServerTable<T> {
  const debounceMs = opts.debounceMs ?? 300;
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(opts.pageSize ?? 25);
  const [sort, setSort] = useState<SortingState>(opts.sort ?? []);
  const [searchText, setSearchText] = useState('');
  const [search, setSearchDebounced] = useState('');
  const [rows, setRows] = useState<T[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [tick, setTick] = useState(0);
  const fetchRef = useRef(fetchPage);
  fetchRef.current = fetchPage;
  const seq = useRef(0);

  // Debounce the typed text into the effective search.
  useEffect(() => {
    if (searchText === search) return;
    const t = setTimeout(() => { setSearchDebounced(searchText); setPage(1); }, debounceMs);
    return () => clearTimeout(t);
  }, [searchText, search, debounceMs]);

  // External filters changed: back to page 1 and re-fetch once (page + version update in one render).
  const [version, setVersion] = useState(0);
  // Compare with the previous deps (not a first-run flag) so StrictMode's mount/unmount/mount replay is a no-op.
  const prevDeps = useRef(deps);
  useEffect(() => {
    const prev = prevDeps.current;
    if (prev.length === deps.length && deps.every((d, i) => Object.is(d, prev[i]))) return;
    prevDeps.current = deps;
    setPage(1);
    setVersion((v) => v + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  const query = useMemo<ServerQuery>(() => {
    const q: ServerQuery = { page, limit: pageSize };
    const s = sort[0];
    if (s) { q.sort = s.id; q.dir = s.desc ? 'desc' : 'asc'; }
    if (search.trim()) q.search = search.trim();
    return q;
  }, [page, pageSize, sort, search]);

  const lastKey = useRef<string | null>(null);
  useEffect(() => {
    // StrictMode replays effects with the same state: skip an identical request that was just sent.
    const key = JSON.stringify([query, tick, version]);
    if (key === lastKey.current) return;
    lastKey.current = key;
    const run = ++seq.current;
    setLoading(true);
    setError(null);
    fetchRef.current(query).then(
      (res) => { if (run === seq.current) { setRows(res.rows); setTotal(res.total); } },
      (e: unknown) => { if (run === seq.current) { setRows([]); setTotal(0); setError(e instanceof Error ? e : new Error(String(e))); } },
    ).finally(() => { if (run === seq.current) setLoading(false); });
  }, [query, tick, version]);

  const reload = useCallback(() => setTick((n) => n + 1), []);

  const server: ServerPaging = {
    total, page, pageSize, sort, search: searchText,
    onPageChange: setPage,
    onPageSizeChange: (n) => { setPageSize(n); setPage(1); },
    onSortChange: (s) => { setSort(s); setPage(1); },
    onSearchChange: setSearchText,
  };

  return { rows, total, loading, error, query, reload, setSearch: setSearchText, server };
}
