import { useState } from 'react';
import { PageHeader } from '../../../components/PageHeader';
import { Card } from '../../../components/Card';
import { FormField, Input } from '../../../components/FormField';
import { groupsApi } from '../../../api/groups';
import { notify } from '../../../utils/notify';
import type { Group } from '../../../types/masters';
import { PlainTable, RowActions, formText, useMasterList, useSubmitting, type PlainColumn } from '../../masters/components';

export function GroupsPage() {
  const { rows, loading, error, reload, retry, remove } = useMasterList(groupsApi, 'Delete Group');
  const [formKey, setFormKey] = useState(0);
  const { submitting, guard } = useSubmitting();

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    void guard(() => save(form));
  };

  const save = async (form: HTMLFormElement) => {
    try {
      await groupsApi.create({ name: formText(form, 'grp_name'), description: formText(form, 'description') });
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Could not create group');
      return;
    }
    notify.success('Group Created..');
    setFormKey((k) => k + 1);
    await reload();
  };

  const columns: PlainColumn<Group>[] = [
    { header: 'Sr.No.', cell: (g) => g.id },
    { header: 'Name', cell: (g) => g.name },
    { header: 'Description', cell: (g) => g.description },
    { header: 'Created Date', cell: (g) => g.date },
    { header: 'Action', cell: (g) => <RowActions label={g.name} editTo={`/groups/${g.id}/edit`} onDelete={() => void remove(g)} /> },
  ];

  return (
    <>
      <PageHeader title="Create Group" />
      <Card className="master-form">
        <form key={formKey} onSubmit={onSubmit} aria-label="Create Group">
          <div className="master-form__grid">
            <FormField label="Group Name" required><Input name="grp_name" /></FormField>
            <FormField label="Description"><Input name="description" /></FormField>
          </div>
          <div className="master-form__actions master-form__actions--center">
            <button type="submit" className="btn btn--primary" disabled={submitting}>Create Group</button>
          </div>
        </form>
      </Card>
      <Card title="GROUP DETAILS">
        <PlainTable columns={columns} rows={rows} rowKey={(g) => g.id} loading={loading} error={error} onRetry={retry} emptyMessage="No groups yet" />
      </Card>
    </>
  );
}
