import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { parcelsApi } from '../../../api/parcels';
import { errorMessage } from '../../../api/http';
import { Input } from '../../../components/FormField';
import type { Parcel } from '../../../types/parcel';
import { todayYmd } from '../../../utils/dates';
import { notify } from '../../../utils/notify';
import { RangeFields } from './RangeFields';
import './reports.css';

interface Props<R extends { rows: Parcel[] }> {
  /** Backend report for the exact consignor + date range; no rows alerts "No record". */
  find: (name: string, from: string, to: string) => Promise<R>;
  /** Extra buttons after Search (Excel, PDF); a function receives the current result (null before a search). */
  actions: ReactNode | ((result: R | null) => ReactNode);
  children: (result: R) => ReactNode;
}

/**
 * find.php: consignor names (parcel.from_full_name) starting with the typed text, one entry per name. Uses the paged
 * parcel search (GET /parcels?search=, newest 100) and keeps the distinct names that start with the text.
 */
function useConsignorNames(text: string, debounceMs = 300): string[] {
  const [names, setNames] = useState<string[]>([]);
  const seq = useRef(0);
  useEffect(() => {
    const run = ++seq.current;
    const q = text.trim();
    if (!q) { setNames([]); return; }
    const t = setTimeout(() => {
      parcelsApi.query({ search: q, limit: 100 }).then(
        (page) => {
          if (run !== seq.current) return;
          const lower = q.toLowerCase();
          setNames([...new Set(page.rows.map((p) => p.consignorName))].filter((n) => n.toLowerCase().startsWith(lower)));
        },
        () => { /* suggestions are best effort */ },
      );
    }, debounceMs);
    return () => clearTimeout(t);
  }, [text, debounceMs]);
  return names;
}

/** Shared filter of individual_report / cross_report: "Search By Name" typeahead, Start, End, Search; nothing shows before a search. */
export function ConsignorSearch<R extends { rows: Parcel[] }>({ find, actions, children }: Props<R>) {
  const today = todayYmd();
  const listId = useId();
  const [name, setName] = useState('');
  const [range, setRange] = useState({ from: today, to: today });
  const [result, setResult] = useState<R | null>(null);
  const [busy, setBusy] = useState(false);
  const names = useConsignorNames(name);

  const search = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!name.trim()) { notify.error('No record'); setResult(null); return; }
    setBusy(true);
    try {
      const r = await find(name, range.from, range.to);
      if (r.rows.length === 0) { notify.error('No record'); setResult(null); return; }
      setResult(r);
    } catch (err) {
      notify.error(errorMessage(err, 'Could not load the report'));
      setResult(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <form className="filter-panel filter-bar report-bar no-print" onSubmit={(e) => void search(e)} autoComplete="off">
        <div className="field">
          <label htmlFor={`${listId}-name`}>Search</label>
          <Input id={`${listId}-name`} type="text" list={listId} placeholder="Search By Name" value={name} onChange={(e) => setName(e.target.value)} />
          <datalist id={listId}>{names.map((n) => <option key={n} value={n} />)}</datalist>
        </div>
        <RangeFields fromLabel="Start" toLabel="End" from={range.from} to={range.to} onChange={setRange} />
        <div className="filter-bar__actions">
          <button type="submit" className="btn btn--primary" disabled={busy}>Search</button>
          {typeof actions === 'function' ? actions(result) : actions}
        </div>
      </form>
      {result && children(result)}
    </>
  );
}
