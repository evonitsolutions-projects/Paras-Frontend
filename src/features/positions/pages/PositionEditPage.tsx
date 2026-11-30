import { Link, useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../components/PageHeader';
import { Card } from '../../../components/Card';
import { positionsApi } from '../../../api/positions';
import { notify } from '../../../utils/notify';
import { useRecord, RecordState, useSubmitting } from '../../masters/components';
import { PositionFields, readPosition } from '../components/PositionFields';

export function PositionEditPage() {
  const { id, record, state, error } = useRecord(positionsApi);
  const { submitting, guard } = useSubmitting();
  const navigate = useNavigate();

  if (state !== 'ready' || !record) return <RecordState state={state} error={error} entity="Position" />;

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    void guard(() => save(form));
  };

  const save = async (form: HTMLFormElement) => {
    try {
      await positionsApi.update(id, readPosition(form));
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Could not update position');
      return;
    }
    notify.success('Position Updated Successfully..');
    navigate('/positions');
  };

  return (
    <>
      <PageHeader title="Update Position" />
      <Card title="Position Form" className="master-form">
        <form onSubmit={onSubmit} aria-label="Update Position">
          <PositionFields defaults={record} />
          <div className="master-form__actions">
            <button type="submit" className="btn btn--primary" disabled={submitting}>Update</button>
            <Link className="btn" to="/positions">Back</Link>
          </div>
        </form>
      </Card>
    </>
  );
}
