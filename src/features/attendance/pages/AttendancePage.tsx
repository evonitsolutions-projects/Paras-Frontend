import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { PageHeader } from '../../../components/PageHeader';
import { Card } from '../../../components/Card';
import { attendanceApi } from '../../../api/attendance';
import { errorMessage } from '../../../api/http';
import type { AttendanceSummaryRow } from '../../../types/hr';
import { todayYmd } from '../../../utils/dates';
import { notify } from '../../../utils/notify';
import { Spinner } from '../../../components/Spinner';
import { RangeForm } from '../../hr/components/RangeForm';
import '../../hr/components/hr.css';

/** view_attendance: present / absent totals per employee for the chosen days (default: this month so far). */
export function AttendancePage() {
  const today = todayYmd();
  const [range, setRange] = useState({ from: `${today.slice(0, 7)}-01`, to: today });
  const [rows, setRows] = useState<AttendanceSummaryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const retry = useCallback(() => setTick((n) => n + 1), []);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(null);
    // Only employees with at least one attendance row (ever) are listed (server side, as the PHP join).
    attendanceApi.summary(range.from, range.to).then(
      (s) => { if (alive) setRows(s.rows); },
      (e: unknown) => {
        if (!alive) return;
        const m = errorMessage(e, 'Could not load attendance');
        setRows([]);
        setError(m);
        notify.error(m);
      },
    ).finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [range, tick]);

  return (
    <>
      <PageHeader title="View Attendence" />
      <Card>
        <p className="note hr-red">Select days to get Employee Attendence</p>
        <RangeForm key={`${range.from}|${range.to}`} from={range.from} to={range.to} submitLabel="View Attendence" onSubmit={setRange}>
          <Link to="/attendance/new" className="btn"><Plus size={16} aria-hidden="true" /> Add Attendance</Link>
        </RangeForm>
        <div className="table-wrap" aria-busy={loading || undefined}>
          <table className="table">
            <thead>
              <tr><th colSpan={5} scope="colgroup">{`From:${range.from}`}</th></tr>
              <tr><th colSpan={5} scope="colgroup">{`To:${range.to}`}</th></tr>
              <tr>
                <th scope="col">Employee No</th><th scope="col">Name</th><th scope="col">Total Days Present</th><th scope="col">Total Days Absent</th><th scope="col">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading && rows.length === 0 && <tr><td colSpan={5}><Spinner label="Loading attendance" /></td></tr>}
              {!loading && error && (
                <tr><td colSpan={5} role="alert">{error} <button type="button" className="btn btn--sm" onClick={retry}>Retry</button></td></tr>
              )}
              {rows.map((r) => (
                <tr key={r.employeeId}>
                  <td>{r.employeeId}</td>
                  <td>{r.name}</td>
                  <td>{r.present}</td>
                  <td>{r.absent}</td>
                  <td><Link className="btn btn--sm btn--primary" to={`/attendance/${r.employeeId}?from=${range.from}&to=${range.to}`}>View</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
