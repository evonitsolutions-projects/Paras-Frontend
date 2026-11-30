import { useState } from 'react';
import { PageHeader } from '../../../components/PageHeader';
import { Card } from '../../../components/Card';
import { positionsApi } from '../../../api/positions';
import { notify } from '../../../utils/notify';
import type { Position } from '../../../types/masters';
import { PlainTable, RowActions, useMasterList, useSubmitting, type PlainColumn } from '../../masters/components';
import { PositionFields, readPosition } from '../components/PositionFields';

export function PositionsPage() {
  const { rows, loading, error, reload, retry, remove } = useMasterList(positionsApi, 'Delete Position');
  const [formKey, setFormKey] = useState(0);
  const { submitting, guard } = useSubmitting();

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    void guard(() => save(form));
  };

  const save = async (form: HTMLFormElement) => {
    try {
      await positionsApi.create(readPosition(form));
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Could not add position');
      return;
    }
    notify.success('Data Added');
    setFormKey((k) => k + 1);
    await reload();
  };

  const columns: PlainColumn<Position>[] = [
    { header: 'Sr.No.', cell: (p) => p.id },
    { header: 'Position', cell: (p) => p.name },
    { header: 'Per Day Salary', cell: (p) => p.perDaySalary },
    { header: 'Action', cell: (p) => <RowActions label={p.name} editTo={`/positions/${p.id}/edit`} onDelete={() => void remove(p)} /> },
  ];

  return (
    <>
      <PageHeader title="Add Position" />
      <div className="master-split">
        <Card title="Position Form" className="master-form">
          <form key={formKey} onSubmit={onSubmit} aria-label="Position Form">
            <PositionFields />
            <div className="master-form__actions">
              <button type="submit" className="btn btn--primary" disabled={submitting}>Save</button>
              <button type="reset" className="btn btn--danger">Clear</button>
            </div>
          </form>
        </Card>
        <Card>
          <PlainTable columns={columns} rows={rows} rowKey={(p) => p.id} loading={loading} error={error} onRetry={retry} emptyMessage="No positions yet" />
        </Card>
      </div>
    </>
  );
}
