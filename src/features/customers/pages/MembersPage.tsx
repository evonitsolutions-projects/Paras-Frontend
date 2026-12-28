import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useReactToPrint } from 'react-to-print';
import { PageHeader } from '../../../components/PageHeader';
import { Card } from '../../../components/Card';
import { customersApi } from '../../../api/customers';
import { notify } from '../../../utils/notify';
import type { Customer } from '../../../types/masters';
import { useIsManager } from '../../../auth/useAuth';
import { PlainTable, RowActions, stampColumns, useMasterList, useSubmitting, type PlainColumn } from '../../masters/components';
import { MemberFields } from '../components/MemberFields';
import { readMember } from '../components/memberInput';

export function MembersPage() {
  const { rows, loading, error, reload, retry, remove } = useMasterList(customersApi, 'Delete Member');
  const isManager = useIsManager();
  const [formKey, setFormKey] = useState(0);
  const { submitting, guard } = useSubmitting();
  const printRef = useRef<HTMLDivElement>(null);
  const print = useReactToPrint({ contentRef: printRef, documentTitle: 'Customer Details' });

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    void guard(() => save(form));
  };

  const save = async (form: HTMLFormElement) => {
    try {
      await customersApi.create(readMember(form));
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Could not add member');
      return;
    }
    notify.success('Member Added Successfully..');
    setFormKey((k) => k + 1);
    await reload();
  };

  const columns: PlainColumn<Customer>[] = [
    { header: 'Sr.No.', cell: (c) => c.id },
    { header: 'Full Name', cell: (c) => c.name },
    { header: 'Mobile Number', cell: (c) => c.phone },
    { header: 'Mobile Number2', cell: (c) => c.phone1 },
    { header: 'Email', cell: (c) => c.email },
    { header: 'Landmark', cell: (c) => c.landmark },
    { header: 'City', cell: (c) => c.city },
    ...stampColumns<Customer>(!isManager),
    { header: 'Action', cell: (c) => <RowActions label={c.name} editTo={`/members/${c.id}/edit`} {...(isManager ? {} : { onDelete: () => void remove(c) })} /> },
  ];

  return (
    <>
      <PageHeader title="Add Customer" />
      <Card className="master-form no-print">
        <form key={formKey} onSubmit={onSubmit} aria-label="Add Customer">
          <MemberFields />
          <div className="master-form__actions master-form__actions--center">
            <button type="submit" className="btn btn--primary" disabled={submitting}>Submit</button>
            <Link className="btn" to="/parcels/new">Back to Parcel</Link>
          </div>
        </form>
      </Card>
      <Card title="CUSTOMER DETAILS" actions={<button type="button" className="btn btn--sm no-print" onClick={() => print()}>PDF</button>}>
        <div ref={printRef}>
          <PlainTable columns={columns} rows={rows} rowKey={(c) => c.id} loading={loading} error={error} onRetry={retry} emptyMessage="No customers yet" />
        </div>
      </Card>
    </>
  );
}
