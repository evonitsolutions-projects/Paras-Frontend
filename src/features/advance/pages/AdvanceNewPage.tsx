import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../../../components/PageHeader';
import { Card } from '../../../components/Card';
import { FormField, Input, Select, Textarea } from '../../../components/FormField';
import { advanceApi } from '../../../api/advance';
import { employeeName, employeesApi } from '../../../api/employees';
import { errorMessage } from '../../../api/http';
import type { Employee } from '../../../types/hr';
import { notify } from '../../../utils/notify';
import { useSubmitting } from '../../masters/components';
import '../../hr/components/hr.css';

/** add_advance_pay: give an advance (dated today, not returned). The form stays on screen afterwards. */
export function AdvanceNewPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [formKey, setFormKey] = useState(0);
  const { submitting, guard } = useSubmitting();

  useEffect(() => {
    employeesApi.list().then(setEmployees, (e: unknown) => notify.error(errorMessage(e, 'Could not load employees')));
  }, []);

  // The server dates the advance today and marks it not returned.
  const save = async (form: HTMLFormElement) => {
    const f = new FormData(form);
    try {
      await advanceApi.give({ employeeId: Number(f.get('emp_id')), amount: Number(f.get('amount')), purpose: String(f.get('purpose')).trim() });
    } catch (err) {
      notify.error(errorMessage(err, 'Could not give advance'));
      return;
    }
    notify.success('Advance Given..');
    setFormKey((k) => k + 1);
  };

  return (
    <>
      <PageHeader title="Advance Payment" actions={<Link to="/salary/advance" className="btn">View Advance Payment List</Link>} />
      <Card>
        <form key={formKey} onSubmit={(e) => { e.preventDefault(); const f = e.currentTarget; void guard(() => save(f)); }} aria-label="Advance Payment" className="form-grid form-grid--2 hr-form--narrow">
          <FormField label="Employee No. :" required>
            <Select name="emp_id" defaultValue="">
              <option value="" disabled>Select Employee No/Name</option>
              {employees.map((e) => <option key={e.id} value={e.id}>{`${e.id}-${employeeName(e)}`}</option>)}
            </Select>
          </FormField>
          <FormField label="Amount" required><Input name="amount" type="number" /></FormField>
          <FormField label="Purpose Of Taking" required className="span-12"><Textarea name="purpose" rows={2} /></FormField>
          <div className="form-actions span-12">
            <button type="submit" className="btn btn--primary" disabled={submitting}>Save</button>
            <button type="button" className="btn btn--danger">Cancel</button>
          </div>
        </form>
      </Card>
    </>
  );
}
