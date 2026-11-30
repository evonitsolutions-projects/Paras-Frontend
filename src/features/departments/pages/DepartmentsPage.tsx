import { useState } from 'react';
import { PageHeader } from '../../../components/PageHeader';
import { Card } from '../../../components/Card';
import { FormField, Textarea } from '../../../components/FormField';
import { departmentsApi } from '../../../api/departments';
import { notify } from '../../../utils/notify';
import type { Department } from '../../../types/masters';
import { PlainTable, RowActions, formText, useMasterList, useSubmitting, type PlainColumn } from '../../masters/components';

export function DepartmentsPage() {
  const { rows, loading, error, reload, retry, remove } = useMasterList(departmentsApi, "Delete Department Detail's");
  const [formKey, setFormKey] = useState(0);
  const { submitting, guard } = useSubmitting();

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    void guard(() => save(form));
  };

  const save = async (form: HTMLFormElement) => {
    try {
      await departmentsApi.create({ name: formText(form, 'dept_name') });
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Could not add department');
      return;
    }
    notify.success('Department Added Successfully.');
    setFormKey((k) => k + 1);
    await reload();
  };

  const columns: PlainColumn<Department>[] = [
    { header: 'Sr.No.', cell: (d) => d.id },
    { header: 'Department', cell: (d) => d.name },
    { header: 'Action', cell: (d) => <RowActions label={d.name} editTo={`/departments/${d.id}/edit`} onDelete={() => void remove(d)} /> },
  ];

  return (
    <>
      <PageHeader title="Add Department" />
      <div className="master-split">
        <Card title="Department Form" className="master-form">
          <form key={formKey} onSubmit={onSubmit} aria-label="Department Form">
            <FormField label="Department Name" required><Textarea name="dept_name" rows={2} /></FormField>
            <div className="master-form__actions">
              <button type="submit" className="btn btn--primary" disabled={submitting}>Save</button>
              <button type="reset" className="btn btn--danger">Clear</button>
            </div>
          </form>
        </Card>
        <Card>
          <PlainTable columns={columns} rows={rows} rowKey={(d) => d.id} loading={loading} error={error} onRetry={retry} emptyMessage="No departments yet" />
        </Card>
      </div>
    </>
  );
}
