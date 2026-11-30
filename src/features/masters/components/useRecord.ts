import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { errorMessage, isApiError } from '../../../api/http';

interface Source<T> { get(id: number): Promise<T> }

/**
 * Loads the record named by the `:id` route param for the update pages.
 * state: 'missing' for a 404 (or a non-numeric id), 'error' for any other failure (message in `error`).
 */
export function useRecord<T>(api: Source<T>) {
  const { id } = useParams();
  const [record, setRecord] = useState<T | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'missing' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    const n = Number(id);
    if (!Number.isInteger(n) || n <= 0) { setState('missing'); return; }
    setState('loading');
    api.get(n).then(
      (r) => { if (live) { setRecord(r); setState('ready'); } },
      (e: unknown) => {
        if (!live) return;
        if (isApiError(e, 404)) setState('missing');
        else { setError(errorMessage(e, 'Could not load the record')); setState('error'); }
      },
    );
    return () => { live = false; };
  }, [api, id]);
  return { id: Number(id), record, state, error };
}
