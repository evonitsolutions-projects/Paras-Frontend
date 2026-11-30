import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { PageHeader } from '../../../components/PageHeader';
import { Card } from '../../../components/Card';
import { salaryApi } from '../../../api/salary';
import { errorMessage } from '../../../api/http';
import type { SalaryRecord } from '../../../types/hr';
import { notify } from '../../../utils/notify';
import { PlainTable, type PlainColumn } from '../../masters/components';
import { RangeForm } from '../../hr/components/RangeForm';
import '../../hr/components/hr.css';

const columns: PlainColumn<SalaryRecord>[] = [
  { header: 'Date', cell: (r) => r.givenDate },
  { header: 'Employee No', cell: (r) => r.employeeId },
  { header: 'Name', cell: (r) => r.employeeName.trim() || '-' },
  { header: 'Amount', cell: (r) => r.total },
];

/** view_salary_details: salary given in the chosen date range; no rows until the filter is used. */
export function SalaryDetailsPage() {
  const [range, setRange] = useState<{ from: string; to: string } | null>(null);
  const [rows, setRows] = useState<SalaryRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const retry = useCallback(() => setTick((n) => n + 1), []);

  useEffect(() => {
    if (!range) return;
    let alive = true;
    setLoading(true);
    setError(null);
    // given_date BETWEEN from AND to on the server. The legacy GROUP BY hid repeat payments; every payment is listed.
    salaryApi.list(range.from, range.to).then(
      (r) => { if (alive) setRows(r); },
      (e: unknown) => {
        if (!alive) return;
        const m = errorMessage(e, 'Could not load salary details');
        setRows([]);
        setError(m);
        notify.error(m);
      },
    ).finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [range, tick]);

  return (
    <>
      <PageHeader title="View Salary Details" actions={<Link to="/salary/new" className="btn btn--primary"><Plus size={16} aria-hidden="true" /> Add Salary</Link>} />
      <Card>
        <RangeForm required submitLabel="View Report" onSubmit={setRange} />
        <PlainTable columns={columns} rows={range ? rows : []} rowKey={(r) => r.id} loading={loading} error={error} onRetry={retry} emptyMessage="" />
      </Card>
    </>
  );
}
