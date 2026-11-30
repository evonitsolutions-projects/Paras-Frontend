import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/PageHeader';
import { Card } from '../../../components/Card';
import { FormField, Input } from '../../../components/FormField';
import { groupsApi } from '../../../api/groups';
import { notify } from '../../../utils/notify';
import { formText, useRecord, RecordState, useSubmitting } from '../../masters/components';

export function GroupEditPage() {
  const { id, record, state, error } = useRecord(groupsApi);
  const { submitting, guard } = useSubmitting();
  const navigate = useNavigate();

  if (state !== 'ready' || !record) return <RecordState state={state} error={error} entity="Group" />;

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    void guard(() => save(form));
  };

  const save = async (form: HTMLFormElement) => {
    try {
      await groupsApi.update(id, { name: formText(form, 'grp_name'), description: formText(form, 'description') });
    } catch {
      notify.error('Error while Updating data');
      return;
    }
    notify.success('Data Updated');
    navigate('/groups');
  };

  return (
    <>
      <PageHeader title="Update Group" />
      <Card className="master-form">
        <form onSubmit={onSubmit} aria-label="Update Group">
          <div className="master-form__grid">
            <FormField label="Group Name" required><Input name="grp_name" defaultValue={record.name} /></FormField>
            <FormField label="Description" required><Input name="description" defaultValue={record.description} /></FormField>
          </div>
          <div className="master-form__actions master-form__actions--center">
            <button type="submit" className="btn btn--primary" disabled={submitting}>Update</button>
          </div>
        </form>
      </Card>
    </>
  );
}
