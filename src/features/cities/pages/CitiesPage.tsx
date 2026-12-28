import { useState } from 'react';
import { PageHeader } from '../../../components/PageHeader';
import { Card } from '../../../components/Card';
import { FormField, Input } from '../../../components/FormField';
import { citiesApi } from '../../../api/cities';
import { useIsManager } from '../../../auth/useAuth';
import { notify } from '../../../utils/notify';
import type { City } from '../../../types/masters';
import { PlainTable, RowActions, formText, stampColumns, useMasterList, useSubmitting, type PlainColumn } from '../../masters/components';

export function CitiesPage() {
  const { rows, loading, error, reload, retry, remove } = useMasterList(citiesApi, 'Delete Place');
  const isManager = useIsManager();
  const [formKey, setFormKey] = useState(0);
  const [editing, setEditing] = useState<{ id: number; name: string } | null>(null);
  const { submitting, guard } = useSubmitting();

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    void guard(() => save(form));
  };

  const save = async (form: HTMLFormElement) => {
    try {
      await citiesApi.create({ name: formText(form, 'city_name') });
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Could not add material');
      return;
    }
    notify.success('Place Added.');
    setFormKey((k) => k + 1);
    await reload();
  };

  const saveEdit = () => guard(async () => {
    if (!editing) return;
    try {
      await citiesApi.update(editing.id, { name: editing.name.trim() });
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Could not update material');
      return;
    }
    notify.success('Place Updated.');
    setEditing(null);
    await reload();
  });

  const columns: PlainColumn<City>[] = [
    { header: 'Sr.No.', cell: (m) => m.id },
    {
      header: 'City Name',
      cell: (m) => editing?.id === m.id
        ? <Input aria-label="City Name" value={editing.name} onChange={(e) => setEditing({ id: m.id, name: e.target.value })} />
        : m.name,
    },
    ...stampColumns<City>(!isManager),
    {
      header: 'Action',
      cell: (m) => editing?.id === m.id
        ? (
          <div className="master-actions">
            <button type="button" className="btn btn--sm btn--primary" disabled={submitting || !editing.name.trim()} onClick={() => void saveEdit()}>Save</button>
            <button type="button" className="btn btn--sm" onClick={() => setEditing(null)}>Cancel</button>
          </div>
        )
        : <RowActions label={m.name} onEdit={() => setEditing({ id: m.id, name: m.name })} {...(isManager ? {} : { onDelete: () => void remove(m) })} />,
    },
  ];

  return (
    <>
      <PageHeader title="Add City" />
      <Card className="master-form">
        <form key={formKey} onSubmit={onSubmit} aria-label="Add City">
          <FormField label="City Name" required><Input name="city_name" /></FormField>
          <div className="master-form__actions master-form__actions--center">
            <button type="submit" className="btn btn--primary" disabled={submitting}>Submit</button>
          </div>
        </form>
      </Card>
      <Card title="PLACE DETAILS">
        <PlainTable columns={columns} rows={rows} rowKey={(m) => m.id} loading={loading} error={error} onRetry={retry} emptyMessage="No cities yet" />
      </Card>
    </>
  );
}
