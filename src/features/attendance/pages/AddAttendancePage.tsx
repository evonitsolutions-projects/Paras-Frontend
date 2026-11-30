import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/PageHeader';
import { Card } from '../../../components/Card';
import { Select } from '../../../components/FormField';
import { Spinner } from '../../../components/Spinner';
import { attendanceApi } from '../../../api/attendance';
import { employeeName, employeesApi } from '../../../api/employees';
import { errorMessage } from '../../../api/http';
import { LoadError } from '../../hr/components/LoadError';
import type { AttendanceStatus, Employee } from '../../../types/hr';
import { todayYmd } from '../../../utils/dates';
import { notify } from '../../../utils/notify';
import '../../hr/components/hr.css';

/** add_attendance: mark every employee for today only (Present by default) and submit them all at once. */
export function AddAttendancePage() {
  const navigate = useNavigate();
  const today = todayYmd();
  const [employees, setEmployees] = useState<Employee[] | null>(null);
  const [marks, setMarks] = useState<Record<number, AttendanceStatus>>({});
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = () => {
    setError('');
    employeesApi.list().then(setEmployees, (e: unknown) => {
      const m = errorMessage(e, 'Could not load employees');
      setError(m);
      notify.error(m);
    });
  };
  useEffect(load, []);

  // The server marks its own today (the date shown here is the browser's, as the PHP showed the server's).
  const submit = async () => {
    if (saving) return;
    const entries = (employees ?? []).map((e) => ({ employeeId: e.id, status: marks[e.id] ?? 1 }));
    setSaving(true);
    try {
      if (await attendanceApi.addToday(entries) === 'exists') notify.error('Todays Attendence is already Addedd..');
      else notify.success('Attendence Added.');
      navigate('/attendance');
    } catch (e) {
      notify.error(errorMessage(e, 'Could not add attendance'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader title="Add Attendance" />
      <Card>
        <p className="note hr-red">{`Today Date is :${today}`}</p>
        {error && <LoadError message={error} onRetry={load} />}
        {!employees ? !error && <Spinner label="Loading employees" /> : (
          <form onSubmit={(e) => { e.preventDefault(); void submit(); }} aria-label="Add Attendance">
            <div className="table-wrap table-wrap--boxed">
              <table className="table">
                <thead><tr><th scope="col">Emp. No.</th><th scope="col">Emp Name</th><th scope="col">Attendence</th></tr></thead>
                <tbody>
                  {employees.map((e) => (
                    <tr key={e.id}>
                      <td>{e.id}</td>
                      <td>{employeeName(e)}</td>
                      <td>
                        <Select fieldLabel={false} aria-label={`Attendence for ${employeeName(e)}`} value={marks[e.id] ?? 1} onChange={(ev) => setMarks((m) => ({ ...m, [e.id]: Number(ev.target.value) as AttendanceStatus }))}>
                          <option value={1}>Present</option>
                          <option value={0}>Absent</option>
                        </Select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="form-actions"><button type="submit" className="btn btn--primary" disabled={saving || employees.length === 0}>Submit All Attendance</button></div>
          </form>
        )}
      </Card>
    </>
  );
}
