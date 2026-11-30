import { useCallback, useEffect, useState } from 'react';
import { PageHeader } from '../../../components/PageHeader';
import { Card } from '../../../components/Card';
import { FormField, Select } from '../../../components/FormField';
import { customersApi } from '../../../api/customers';
import { groupsApi } from '../../../api/groups';
import { errorMessage } from '../../../api/http';
import { notify } from '../../../utils/notify';
import type { Customer, Group } from '../../../types/masters';
import { PlainTable, useSubmitting, type PlainColumn } from '../../masters/components';

/** add_member_group: tick customers, pick a group, Submit. */
export function GroupMembersPage() {
  const [groups, setGroups] = useState<Group[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [groupId, setGroupId] = useState('');
  const [ticked, setTicked] = useState<number[]>([]);
  const [error, setError] = useState<string | null>(null);
  const { submitting, guard } = useSubmitting();

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    Promise.all([groupsApi.list(), customersApi.list()]).then(
      ([g, c]) => { setGroups(g); setCustomers(c); },
      (e: unknown) => { const msg = errorMessage(e, 'Could not load the list'); setError(msg); notify.error(msg); },
    ).finally(() => setLoading(false));
  }, []);
  useEffect(load, [load]);

  const toggle = (id: number) => setTicked((t) => (t.includes(id) ? t.filter((i) => i !== id) : [...t, id]));

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void guard(save);
  };

  const save = async () => {
    if (ticked.length === 0) { notify.error('Select at least one customer'); return; }
    try {
      await groupsApi.addMembers(Number(groupId), ticked);
    } catch (err) {
      notify.error(err instanceof Error ? err.message : 'Could not add members');
      return;
    }
    notify.success('Members added in Group');
    setTicked([]);
  };

  const columns: PlainColumn<Customer>[] = [
    { header: 'Sr.No.', cell: (c) => c.id },
    { header: 'Full Name', cell: (c) => c.name },
    { header: 'Mobile Number', cell: (c) => c.phone },
    { header: 'Mobile Number2', cell: (c) => c.phone1 },
    { header: 'Email', cell: (c) => c.email },
    { header: 'Landmark', cell: (c) => c.landmark },
    { header: 'City', cell: (c) => c.city },
    { header: 'State', cell: (c) => c.state },
    { header: 'Pin-Code', cell: (c) => c.pincode },
    { header: 'Action', cell: (c) => <input type="checkbox" aria-label={`Select ${c.name}`} checked={ticked.includes(c.id)} onChange={() => toggle(c.id)} /> },
  ];

  return (
    <>
      <PageHeader title="Add Member in Group" />
      <form onSubmit={onSubmit} aria-label="Add Member in Group">
        <Card className="master-form">
          <div className="master-select">
            <FormField label="Select Group:" required>
              <Select name="grp_id" value={groupId} onChange={(e) => setGroupId(e.target.value)}>
                <option value="" disabled>Select Group </option>
                {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
              </Select>
            </FormField>
            <button type="submit" className="btn btn--sm btn--primary" disabled={submitting}>Submit</button>
          </div>
        </Card>
        <Card>
          <PlainTable columns={columns} rows={customers} rowKey={(c) => c.id} loading={loading} error={error} onRetry={load} emptyMessage="No customers yet" />
        </Card>
      </form>
    </>
  );
}
