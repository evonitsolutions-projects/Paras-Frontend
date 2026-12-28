import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../../../components/PageHeader';
import { Input, Select } from '../../../components/FormField';
import { EmptyState } from '../../../components/EmptyState';
import { RETURN_REASON_LABEL, returnsApi, type ReturnReason } from '../../../api/returns';
import { useAsync } from '../../../hooks/useAsync';
import { LoadError } from '../../reports/components/LoadError';

const PAGE_SIZE = 25;
const empty = { driverId: '', reason: '' as ReturnReason | '', from: '', to: '' };
const money = (n: number) => `₹${n.toLocaleString('en-IN')}`;
const when = (iso: string) => iso.replace('T', ' ').slice(0, 16);

/** Parcels the drivers brought back, newest first. Managers only see the parcels they entered. */
export function ReturnedParcelsPage() {
  const [form, setForm] = useState(empty);
  const [filters, setFilters] = useState(empty);
  const [page, setPage] = useState(1);
  const drivers = useAsync(() => returnsApi.drivers(), []);
  const { data, error, loading, reload } = useAsync(
    () => returnsApi.list({ ...(filters.driverId ? { driverId: Number(filters.driverId) } : {}), reason: filters.reason, from: filters.from, to: filters.to, page, limit: PAGE_SIZE }),
    [filters, page],
  );
  const submit = (e: FormEvent) => { e.preventDefault(); setPage(1); setFilters(form); };
  const total = data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <>
      <PageHeader title="Returned Parcels" subtitle="Parcels drivers brought back. They are unassigned again, ready to go out on another trip." />
      <form className="filter-panel filter-bar no-print" onSubmit={submit}>
        <div className="field">
          <label htmlFor="rp-driver">Driver</label>
          <Select id="rp-driver" value={form.driverId} onChange={(e) => setForm({ ...form, driverId: e.target.value })}>
            <option value="">All drivers</option>
            {(drivers.data ?? []).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </Select>
        </div>
        <div className="field">
          <label htmlFor="rp-reason">Reason</label>
          <Select id="rp-reason" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value as ReturnReason | '' })}>
            <option value="">All reasons</option>
            {(Object.keys(RETURN_REASON_LABEL) as ReturnReason[]).map((r) => <option key={r} value={r}>{RETURN_REASON_LABEL[r]}</option>)}
          </Select>
        </div>
        <div className="field"><label htmlFor="rp-from">From</label><Input id="rp-from" type="date" value={form.from} onChange={(e) => setForm({ ...form, from: e.target.value })} /></div>
        <div className="field"><label htmlFor="rp-to">To</label><Input id="rp-to" type="date" value={form.to} onChange={(e) => setForm({ ...form, to: e.target.value })} /></div>
        <button type="submit" className="btn btn--primary">Show</button>
      </form>
      {error && <LoadError title="Could not load the returned parcels" message={error.message} onRetry={() => void reload()} />}
      {!error && !loading && total === 0 && <EmptyState title="No returned parcels" description="Nothing matches these filters." />}
      {!error && total > 0 && (
        <div className="card">
          <div className="table-wrap" aria-busy={loading || undefined}>
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">Returned</th><th scope="col">LR</th><th scope="col">Consignee</th><th scope="col">To</th><th scope="col">Total</th>
                  <th scope="col">Collected</th><th scope="col">Driver</th><th scope="col">Vehicle</th><th scope="col">Reason</th><th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {data?.rows.map((r) => (
                  <tr key={r.id}>
                    <td>{when(r.returnedAt)}</td>
                    <td><Link to={`/parcels/${r.parcelId}/print`}>{r.parcelId}</Link></td>
                    <td>{r.consigneeName}</td>
                    <td>{r.toCity}</td>
                    <td>{money(r.total)}</td>
                    <td>{r.collected > 0 ? money(r.collected) : '-'}</td>
                    <td>{r.driverName}</td>
                    <td>{r.vehicleNo || '-'}</td>
                    <td>
                      {RETURN_REASON_LABEL[r.reason]}
                      {r.note && <><br /><small>{r.note}</small></>}
                    </td>
                    <td>{r.unassigned ? 'Waiting for a vehicle' : 'Sent out again'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="filter-bar no-print">
            <button type="button" className="btn btn--sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
            <span>Page {page} of {pages} ({total} returned)</span>
            <button type="button" className="btn btn--sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        </div>
      )}
    </>
  );
}
