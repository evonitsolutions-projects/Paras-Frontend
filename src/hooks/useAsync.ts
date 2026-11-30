import { useCallback, useEffect, useRef, useState, type DependencyList } from 'react';

export interface AsyncState<T> {
  data: T | undefined;
  /** The rejection of the last load (an ApiError for API calls), or null. */
  error: Error | null;
  loading: boolean;
  /** Runs the loader again (keeps the old data visible while loading). */
  reload: () => Promise<void>;
  /** Replace the data locally (e.g. after a mutation that returns the new row). */
  setData: (data: T | undefined) => void;
}

/**
 * Loads data on mount and whenever `deps` change; ignores results of superseded or unmounted loads.
 *   const { data, loading, error, reload } = useAsync(() => membersApi.list(), []);
 */
export function useAsync<T>(load: () => Promise<T>, deps: DependencyList): AsyncState<T> {
  const [data, setData] = useState<T | undefined>(undefined);
  const [error, setError] = useState<Error | null>(null);
  const [loading, setLoading] = useState(true);
  const seq = useRef(0);
  const loadRef = useRef(load);
  loadRef.current = load;

  const reload = useCallback(async () => {
    const run = ++seq.current;
    setLoading(true);
    setError(null);
    try {
      const value = await loadRef.current();
      if (run === seq.current) setData(value);
    } catch (e) {
      if (run === seq.current) setError(e instanceof Error ? e : new Error(String(e)));
    } finally {
      if (run === seq.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
    return () => { seq.current += 1; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { data, error, loading, reload, setData };
}
