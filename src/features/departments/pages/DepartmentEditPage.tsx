import { Link, useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/PageHeader';
import { Card } from '../../../components/Card';
import { FormField, Textarea } from '../../../components/FormField';
import { departmentsApi } from '../../../api/departments';
import { notify } from '../../../utils/notify';
import { formText, useRecord, RecordState, useSubmitting } from '../../masters/components';

/** The legacy Edit link points at a page that does not exist (404); this is the simple rename it was meant to open. */
export function DepartmentEditPage() {
  const { id, record, state, error } = useRecord(departmentsApi);
  const { submitting, guard } = useSubmitting();
  const navigate = useNavigate();

  if (state !== 'ready' || !record) return <RecordState state={state} error={error} entity="Department" />;

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    void guard(() => save(form));
  };

  const save = async (form: HTMLFormElement) => {
    try {
      await departmentsApi.update(id, { name: formText(form, 'dept_name') });
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Could not update department');
      return;
    }
    notify.success('Department Updated Successfully.');
    navigate('/departments');
  };

  return (
    <>
      <PageHeader title="Update Department" />
      <Card title="Department Form" className="master-form">
        <form onSubmit={onSubmit} aria-label="Update Department">
          <FormField label="Department Name" required><Textarea name="dept_name" rows={2} defaultValue={record.name} /></FormField>
          <div className="master-form__actions">
            <button type="submit" className="btn btn--primary" disabled={submitting}>Update</button>
            <Link className="btn btn--danger" to="/departments">Back</Link>
          </div>
        </form>
      </Card>
    </>
  );
}
