import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/PageHeader';
import { Card } from '../../../components/Card';
import { customersApi } from '../../../api/customers';
import { notify } from '../../../utils/notify';
import { useRecord, RecordState, useSubmitting } from '../../masters/components';
import { MemberFields } from '../components/MemberFields';
import { readMember } from '../components/memberInput';

export function MemberEditPage() {
  const { id, record, state, error } = useRecord(customersApi);
  const { submitting, guard } = useSubmitting();
  const navigate = useNavigate();

  if (state !== 'ready' || !record) return <RecordState state={state} error={error} entity="Member" />;

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    void guard(() => save(form));
  };

  const save = async (form: HTMLFormElement) => {
    try {
      await customersApi.update(id, readMember(form));
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Could not update member');
      return;
    }
    notify.success('Member Details Updated Successfully..');
    navigate('/members');
  };

  return (
    <>
      <PageHeader title="Update Member Details" />
      <Card className="master-form">
        <form onSubmit={onSubmit} aria-label="Update Member Details">
          <MemberFields defaults={record} phoneRequired />
          <div className="master-form__actions master-form__actions--center">
            <button type="submit" className="btn btn--primary" disabled={submitting}>Submit</button>
          </div>
        </form>
      </Card>
    </>
  );
}
