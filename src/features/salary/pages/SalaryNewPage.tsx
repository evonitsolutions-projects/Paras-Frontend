import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/PageHeader';
import { Card } from '../../../components/Card';
import { FormField, Input, Select } from '../../../components/FormField';
import { salaryApi } from '../../../api/salary';
import { employeeName, employeesApi } from '../../../api/employees';
import { errorMessage } from '../../../api/http';
import type { Employee, SalaryPreview } from '../../../types/hr';
import { notify } from '../../../utils/notify';
import { useSubmitting } from '../../masters/components';
import '../../hr/components/hr.css';

/**
 * add_salary: pick a range and employee, "Get Salary" shows the PHP calculation (computed by the backend), "Give
 * Salary" records it (the backend recomputes the total).
 */
export function SalaryNewPage() {
  const navigate = useNavigate();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [details, setDetails] = useState<SalaryPreview | null>(null);
  const calc = useSubmitting();
  const giving = useSubmitting();

  useEffect(() => {
    employeesApi.list().then(setEmployees, (e: unknown) => notify.error(errorMessage(e, 'Could not load employees')));
  }, []);

  // null (no attendance in the range) shows nothing, as the PHP did.
  const getSalary = async (form: HTMLFormElement) => {
    const f = new FormData(form);
    try {
      setDetails(await salaryApi.calculate(Number(f.get('emp_id')), String(f.get('from')), String(f.get('to'))));
    } catch (err) {
      setDetails(null);
      notify.error(errorMessage(err, 'Could not calculate salary'));
    }
  };

  const give = async (d: SalaryPreview) => {
    try {
      await salaryApi.give({ employeeId: d.employeeId, from: d.from, to: d.to });
    } catch (err) {
      notify.error(errorMessage(err, 'Could not give salary'));
      return;
    }
    notify.success('Salary Is Given..');
    navigate('/salary/details');
  };

  return (
    <>
      <PageHeader title="Give Salary To Employee" />
      <div className="hr-split">
        <Card title="ENTER EMPLOYEE INFO TO CALCULATE SALARY" className="hr-card--red">
          <form onSubmit={(e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const f = e.currentTarget; void calc.guard(() => getSalary(f)); }} aria-label="Calculate Salary">
            <FormField label="From" required><Input name="from" type="date" /></FormField>
            <FormField label="To" required><Input name="to" type="date" /></FormField>
            <FormField label="Select Employee Number/Name" required>
              <Select name="emp_id" defaultValue="">
                <option value="" disabled>Select Employee No/Name</option>
                {employees.map((e) => <option key={e.id} value={e.id}>{`${e.id}-${employeeName(e)}`}</option>)}
              </Select>
            </FormField>
            <div className="form-actions form-actions--static"><button type="submit" className="btn btn--primary" disabled={calc.submitting}>Get Salary</button></div>
          </form>
        </Card>
        {details && (
          <Card title="Salary Details">
            <table className="table table--compact hr-detail">
              <tbody>
                <tr><td>{`From: ${details.from}`}</td><td colSpan={2}>{`To: ${details.to}`}</td></tr>
                <tr><th scope="row">Emp Id:</th><td colSpan={2}>{details.employeeId}</td></tr>
                <tr><th scope="row">Name:</th><td colSpan={2}>{details.name}</td></tr>
                <tr><th scope="row">Department:</th><td colSpan={2}>{details.department}</td></tr>
                <tr><th scope="row">Position:</th><td colSpan={2}>{details.position}</td></tr>
                <tr>
                  <th scope="row">Salary Status</th>
                  <td colSpan={2} className={details.status === 'Paid' ? 'hr-pos' : 'hr-neg'}>{details.status}</td>
                </tr>
                <tr><th scope="row">Salary Per Day</th><td colSpan={2}>{details.perDay}</td></tr>
                <tr><th scope="row">Present Days:</th><td>{`${details.present} days * ${details.perDay} Rs.`}</td><td>{`${details.presentAmount} Rs.`}</td></tr>
                <tr><th scope="row">Abasent Days:</th><td>{`${details.absent} days * ${details.perDay} Rs.`}</td><td>{`-${details.absentAmount} Rs`}</td></tr>
                <tr><th scope="row">Advance :</th><td>{`${details.advance} Rs.`}</td><td>{`-${details.advance} Rs.`}</td></tr>
                <tr><th scope="row">Total:</th><td colSpan={2}>{`${details.total}Rs.`}</td></tr>
              </tbody>
            </table>
            {details.status !== 'Paid' && (
              <div className="form-actions form-actions--static">
                <button type="button" className="btn btn--primary" disabled={giving.submitting} onClick={() => void giving.guard(() => give(details))}>Give Salary</button>
              </div>
            )}
          </Card>
        )}
      </div>
    </>
  );
}
