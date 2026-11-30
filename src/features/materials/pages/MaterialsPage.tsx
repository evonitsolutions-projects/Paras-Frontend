import { useState } from 'react';
import { PageHeader } from '../../../components/PageHeader';
import { Card } from '../../../components/Card';
import { FormField, Input } from '../../../components/FormField';
import { materialsApi } from '../../../api/materials';
import { notify } from '../../../utils/notify';
import type { Material } from '../../../types/masters';
import { PlainTable, RowActions, formText, useMasterList, useSubmitting, type PlainColumn } from '../../masters/components';

export function MaterialsPage() {
  const { rows, loading, error, reload, retry, remove } = useMasterList(materialsApi, 'Delete Material');
  const [formKey, setFormKey] = useState(0);
  const { submitting, guard } = useSubmitting();

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    void guard(() => save(form));
  };

  const save = async (form: HTMLFormElement) => {
    try {
      await materialsApi.create({ name: formText(form, 'material_name') });
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Could not add material');
      return;
    }
    notify.success('Material Added.');
    setFormKey((k) => k + 1);
    await reload();
  };

  const columns: PlainColumn<Material>[] = [
    { header: 'Sr.No.', cell: (m) => m.id },
    { header: 'Material Name', cell: (m) => m.name },
    { header: 'Action', cell: (m) => <RowActions label={m.name} onDelete={() => void remove(m)} /> },
  ];

  return (
    <>
      <PageHeader title="Add Material" />
      <Card className="master-form">
        <form key={formKey} onSubmit={onSubmit} aria-label="Add Material">
          <FormField label="Material Name" required><Input name="material_name" /></FormField>
          <div className="master-form__actions master-form__actions--center">
            <button type="submit" className="btn btn--primary" disabled={submitting}>Submit</button>
          </div>
        </form>
      </Card>
      <Card title="MATERIAL DETAILS">
        <PlainTable columns={columns} rows={rows} rowKey={(m) => m.id} loading={loading} error={error} onRetry={retry} emptyMessage="No materials yet" />
      </Card>
    </>
  );
}
