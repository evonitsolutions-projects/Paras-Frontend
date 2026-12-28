import { useState, type FormEvent } from 'react';
import { PageHeader } from '../../../components/PageHeader';
import { Input, Select } from '../../../components/FormField';
import { EmptyState } from '../../../components/EmptyState';
import { auditApi, type AuditAction, type AuditEntry } from '../../../api/audit';
import { useAsync } from '../../../hooks/useAsync';
import { LoadError } from '../../reports/components/LoadError';

const PAGE_SIZE = 25;
const ACTION_LABEL: Record<AuditAction, string> = { login: 'Login', create: 'Added', update: 'Changed', delete: 'Deleted' };

const empty = { actorId: '', action: '' as AuditAction | '', from: '', to: '' };

function Details({ entry }: { entry: AuditEntry }) {
  if (entry.before === undefined && entry.after === undefined) return <span>-</span>;
  return (
    <details>
      <summary>View</summary>
      {entry.before !== undefined && <><strong>Before</strong><pre>{JSON.stringify(entry.before, null, 2)}</pre></>}
      {entry.after !== undefined && <><strong>After</strong><pre>{JSON.stringify(entry.after, null, 2)}</pre></>}
    </details>
  );
}

/** Admin only: everything the managers did, newest first, filtered by manager, action and date. */
export function ActivityLogPage() {
  const [form, setForm] = useState(empty);
  const [filters, setFilters] = useState(empty);
  const [page, setPage] = useState(1);
  const actors = useAsync(() => auditApi.actors(), []);
  const { data, error, loading, reload } = useAsync(
    () => auditApi.list({ ...(filters.actorId ? { actorId: Number(filters.actorId) } : {}), action: filters.action, from: filters.from, to: filters.to, page, limit: PAGE_SIZE }),
    [filters, page],
  );
  const submit = (e: FormEvent) => { e.preventDefault(); setPage(1); setFilters(form); };
  const total = data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <>
      <PageHeader title="Activity Log" subtitle="What each manager logged in, added, changed or deleted." />
      <form className="filter-panel filter-bar no-print" onSubmit={submit}>
        <div className="field">
          <label htmlFor="al-actor">Manager</label>
          <Select id="al-actor" value={form.actorId} onChange={(e) => setForm({ ...form, actorId: e.target.value })}>
            <option value="">All managers</option>
            {(actors.data ?? []).map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </Select>
        </div>
        <div className="field">
          <label htmlFor="al-action">Action</label>
          <Select id="al-action" value={form.action} onChange={(e) => setForm({ ...form, action: e.target.value as AuditAction | '' })}>
            <option value="">All actions</option>
            {(Object.keys(ACTION_LABEL) as AuditAction[]).map((a) => <option key={a} value={a}>{ACTION_LABEL[a]}</option>)}
          </Select>
        </div>
        <div className="field"><label htmlFor="al-from">From</label><Input id="al-from" type="date" value={form.from} onChange={(e) => setForm({ ...form, from: e.target.value })} /></div>
        <div className="field"><label htmlFor="al-to">To</label><Input id="al-to" type="date" value={form.to} onChange={(e) => setForm({ ...form, to: e.target.value })} /></div>
        <button type="submit" className="btn btn--primary">Show</button>
      </form>
      {error && <LoadError title="Could not load the activity log" message={error.message} onRetry={() => void reload()} />}
      {!error && !loading && total === 0 && <EmptyState title="No activity yet" description="Nothing matches these filters." />}
      {!error && total > 0 && (
        <div className="card">
          <div className="table-wrap" aria-busy={loading || undefined}>
            <table className="table">
              <thead><tr><th scope="col">When</th><th scope="col">Manager</th><th scope="col">Action</th><th scope="col">What</th><th scope="col">Details</th></tr></thead>
              <tbody>
                {data?.rows.map((r) => (
                  <tr key={r.id}>
                    <td>{r.at}</td>
                    <td>{r.actorName}</td>
                    <td>{ACTION_LABEL[r.action]}</td>
                    <td>{r.summary}</td>
                    <td><Details entry={r} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="filter-bar no-print">
            <button type="button" className="btn btn--sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
            <span>Page {page} of {pages} ({total} entries)</span>
            <button type="button" className="btn btn--sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        </div>
      )}
    </>
  );
}
