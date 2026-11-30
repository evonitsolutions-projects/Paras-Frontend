import { useCallback, useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { PageHeader } from '../../../components/PageHeader';
import { Card } from '../../../components/Card';
import { Spinner } from '../../../components/Spinner';
import { StatusBadge } from '../../../components/StatusBadge';
import { attendanceApi } from '../../../api/attendance';
import { errorMessage } from '../../../api/http';
import type { EmployeeAttendance } from '../../../types/hr';
import { todayYmd } from '../../../utils/dates';
import { notify } from '../../../utils/notify';
import { LoadError } from '../../hr/components/LoadError';
import '../../hr/components/hr.css';

/** view_emp_attendence: one employee's Date / Status rows for the range chosen on the previous page. */
export function EmployeeAttendancePage() {
  const id = Number(useParams().id);
  const [params] = useSearchParams();
  const today = todayYmd();
  const from = params.get('from') || `${today.slice(0, 7)}-01`;
  const to = params.get('to') || today;
  const [data, setData] = useState<EmployeeAttendance | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tick, setTick] = useState(0);
  const retry = useCallback(() => setTick((n) => n + 1), []);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError('');
    attendanceApi.forEmployee(id, from, to).then(
      (d) => { if (alive) setData(d); },
      (e: unknown) => {
        if (!alive) return;
        const m = errorMessage(e, 'Could not load attendance');
        setError(m);
        notify.error(m);
      },
    ).finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [id, from, to, tick]);

  return (
    <>
      <PageHeader title="Employee Attendence" />
      <Card>
        <div className="hr-meta">
          <p>{`From Date : ${from}`}</p>
          <p>{`To Date : ${to}`}</p>
          <p>{`Emp No: ${id}`}</p>
          <p className="hr-pos">{`Total Days Present: ${data?.present ?? 0}`}</p>
          <p>{`Emp Name: ${data?.employee.name ?? ''}`}</p>
          <p className="hr-neg">{`Total Days Absent: ${data?.absent ?? 0}`}</p>
        </div>
        {error && <LoadError message={error} onRetry={retry} />}
        <div className="table-wrap" aria-busy={loading || undefined}>
          <table className="table">
            <thead><tr><th scope="col">Date</th><th scope="col">Status</th></tr></thead>
            <tbody>
              {loading && !data && <tr><td colSpan={2}><Spinner label="Loading attendance" /></td></tr>}
              {(data?.records ?? []).map((r) => (
                <tr key={r.id}>
                  <td>{r.date}</td>
                  <td>{r.status === 0 ? <StatusBadge variant="danger">Absent</StatusBadge> : <StatusBadge variant="success">Present</StatusBadge>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
