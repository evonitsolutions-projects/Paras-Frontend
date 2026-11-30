import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../../../components/PageHeader';
import { reportsApi } from '../../../api/reports';
import { useAsync } from '../../../hooks/useAsync';
import { Spinner } from '../../../components/Spinner';
import { todayYmd } from '../../../utils/dates';
import { RangeFields } from '../components/RangeFields';
import { LoadError } from '../components/LoadError';
import '../components/reports.css';

/** tripsheet_report: one row per vehicle with tripsheet rows in range; View / Print open that vehicle's tripsheet. */
export function TripsheetReportPage() {
  const today = todayYmd();
  const [form, setForm] = useState({ from: today, to: today });
  const [range, setRange] = useState(form);
  const { data, error, loading, reload } = useAsync(() => reportsApi.tripsheets(range.from, range.to), [range]);
  const rows = data ?? [];
  const submit = (e: FormEvent) => { e.preventDefault(); setRange(form); };

  return (
    <>
      <PageHeader title="Tripsheet Report" />
      <form className="filter-panel filter-bar report-bar no-print" onSubmit={submit}>
        <RangeFields from={form.from} to={form.to} onChange={setForm} />
        <button type="submit" className="btn btn--primary">View Report</button>
      </form>
      <div className="card">
      <div className="table-wrap" aria-busy={loading || undefined}>
        <table className="table report-table">
          <thead>
            <tr className="report-title-row"><th colSpan={5}>Tripsheet Report</th></tr>
            <tr className="report-meta"><th colSpan={3}>From: {range.from}</th><th colSpan={2}>To: {range.to}</th></tr>
            <tr><th scope="col">Vehicle No.</th><th scope="col" className="report-num">Total Parcels</th><th scope="col" className="report-num">Total Amount</th><th scope="col">Date</th><th scope="col">Action</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const q = `?from=${range.from}&to=${range.to}`;
              return (
                <tr key={r.vehicleId}>
                  <td>{r.vehicleNo}</td><td className="report-num">{r.totalParcels}</td><td className="report-num">{r.totalAmount}</td><td>{r.date}</td>
                  <td>
                    <div className="report-actions">
                      <Link className="btn btn--sm" to={`/reports/tripsheets/${r.vehicleId}${q}`} aria-label={`View ${r.vehicleNo}`}>View</Link>
                      <Link className="btn btn--sm" to={`/reports/tripsheets/${r.vehicleId}/print${q}`} target="_blank" rel="noopener" aria-label={`Print ${r.vehicleNo}`}>Print</Link>
                    </div>
                  </td>
                </tr>
              );
            })}
            {loading && !data && <tr><td colSpan={5} className="plain-table__empty"><Spinner label="Loading report" /></td></tr>}
            {!loading && !error && rows.length === 0 && <tr><td colSpan={5} className="plain-table__empty table-empty">No data available in table</td></tr>}
          </tbody>
        </table>
      </div>
      </div>
      {error && <LoadError title="Could not load the tripsheet report" message={error.message} onRetry={() => void reload()} />}
    </>
  );
}
