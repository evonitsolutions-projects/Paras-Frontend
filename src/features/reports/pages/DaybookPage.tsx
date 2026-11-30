import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../../../components/PageHeader';
import { reportsApi } from '../../../api/reports';
import { useAsync } from '../../../hooks/useAsync';
import { todayYmd } from '../../../utils/dates';
import { RangeFields } from '../components/RangeFields';
import { LoadError } from '../components/LoadError';
import '../components/reports.css';

/** day_book_report: one summary row for the range with View / Print drill-downs. */
export function DaybookPage() {
  const today = todayYmd();
  const [form, setForm] = useState({ from: today, to: today });
  const [range, setRange] = useState(form);
  const { data, error, loading, reload } = useAsync(() => reportsApi.dayBook(range.from, range.to), [range]);
  const show = (n: number | undefined) => (loading || n === undefined ? '' : n);
  const query = `?from=${range.from}&to=${range.to}`;
  const submit = (e: FormEvent) => { e.preventDefault(); setRange(form); };

  return (
    <>
      <PageHeader title="Day Book" />
      <form className="filter-panel filter-bar report-bar no-print" onSubmit={submit}>
        <RangeFields from={form.from} to={form.to} onChange={setForm} />
        <button type="submit" className="btn btn--primary">View Report</button>
      </form>
      <div className="card">
      <div className="table-wrap" aria-busy={loading || undefined}>
        <table className="table report-table">
          <thead>
            <tr className="report-title-row"><th colSpan={4}>Parcel Report</th></tr>
            <tr className="report-meta"><th colSpan={2}>From: {range.from}</th><th colSpan={2}>To: {range.to}</th></tr>
            <tr><th scope="col" className="report-num">Total Parcels</th><th scope="col" className="report-num">Total Packages</th><th scope="col" className="report-num">Total Amount</th><th scope="col">Action</th></tr>
          </thead>
          <tbody>
            <tr>
              <td className="report-num">{show(data?.totalParcels)}</td><td className="report-num">{show(data?.totalPackages)}</td><td className="report-num">{show(data?.totalAmount)}</td>
              <td>
                <div className="report-actions">
                  <Link className="btn btn--sm" to={`/reports/daybook/view${query}`}>View</Link>
                  <Link className="btn btn--sm" to={`/reports/daybook/print${query}`} target="_blank" rel="noopener">Print</Link>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      </div>
      {error && <LoadError title="Could not load the day book" message={error.message} onRetry={() => void reload()} />}
    </>
  );
}
