import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import type { ColumnDef } from '@tanstack/react-table';
import { PageHeader } from '../../../components/PageHeader';
import { DataTable } from '../../../components/DataTable';
import { useConfirm } from '../../../components/ConfirmDialog';
import { employeeName, employeesApi } from '../../../api/employees';
import { errorMessage } from '../../../api/http';
import { LOGIN_ROLE_LABELS, type Employee, type EmployeeDocKey } from '../../../types/hr';
import { notify } from '../../../utils/notify';
import { RangeForm } from '../../hr/components/RangeForm';
import { DownloadLink } from '../../hr/components/DownloadLink';
import { LoadError } from '../../hr/components/LoadError';
import '../../hr/components/hr.css';

type Row = Employee & { name: string; department: string; position: string; loginText: string };

const download = (e: Row, doc: EmployeeDocKey) =>
  (e[doc] ? <DownloadLink href={employeesApi.documentUrl(e.id, doc)} onDownload={() => employeesApi.download(e.id, doc)} /> : null);

export function EmployeesPage() {
  const confirm = useConfirm();
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [range, setRange] = useState({ from: '', to: '' });

  // "View Report": join_date BETWEEN from AND to on the server; a blank bound is open-ended.
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const emps = await employeesApi.list(range);
      setRows(emps.map((e) => ({ ...e, name: employeeName(e), department: e.departmentName || '-', position: e.positionName || '-', loginText: e.login ? `${e.login.username} (${LOGIN_ROLE_LABELS[e.login.role]})` : e.username })));
      setError('');
    } catch (e) {
      const message = errorMessage(e, 'Could not load employees');
      setError(message);
      notify.error(message);
    } finally { setLoading(false); }
  }, [range]);
  useEffect(() => { void load(); }, [load]);

  const remove = useCallback(async (e: Row) => {
    const ok = await confirm({ title: 'Delete Employee', message: 'Do You Really Want To Delete This Data?', confirmLabel: 'OK', cancelLabel: 'Cancel', danger: true });
    if (!ok) return;
    try {
      await employeesApi.remove(e.id);
      notify.success('Record Deleted..');
      await load();
    } catch (err) {
      notify.error(errorMessage(err, 'Could not delete employee'));
    }
  }, [confirm, load]);

  const columns = useMemo<ColumnDef<Row, any>[]>(() => [ // eslint-disable-line @typescript-eslint/no-explicit-any
    { accessorKey: 'id', header: 'Sr.No' },
    { accessorKey: 'name', header: 'Name' },
    { accessorKey: 'dob', header: 'Date Of Birth' },
    { accessorKey: 'position', header: 'Position' },
    { accessorKey: 'department', header: 'Department' },
    { accessorKey: 'joinDate', header: 'Joining Date' },
    { accessorKey: 'contactNumber', header: 'Contact' },
    { accessorKey: 'monthlySalary', header: 'Salary' },
    { accessorKey: 'pan', header: 'PAN', enableSorting: false, cell: ({ row }) => download(row.original, 'pan') },
    { accessorKey: 'licence', header: 'License', enableSorting: false, cell: ({ row }) => download(row.original, 'licence') },
    { accessorKey: 'loginText', header: 'Username' },
    {
      id: 'actions', header: 'Action', enableSorting: false,
      cell: ({ row }) => {
        const e = row.original;
        return (
          <div className="hr-actions">
            <Link className="btn btn--sm btn--icon" aria-label={`Edit ${e.name}`} title="Edit" to={`/employees/${e.id}/edit`}><Pencil size={16} aria-hidden="true" /></Link>
            <button type="button" className="btn btn--sm btn--icon btn--ghost hr-actions__delete" aria-label={`Delete ${e.name}`} title="Delete" onClick={() => void remove(e)}><Trash2 size={16} aria-hidden="true" /></button>
          </div>
        );
      },
    },
  ], [remove]);

  return (
    <>
      <PageHeader
        title="Employee List"
        actions={<Link to="/employees/new" className="btn btn--primary"><Plus size={16} aria-hidden="true" /> Add New Employee</Link>}
      />
      <RangeForm submitLabel="View Report" onSubmit={setRange} />
      {error && <LoadError message={error} onRetry={() => void load()} />}
      <DataTable<Row> columns={columns} data={rows} loading={loading} getRowId={(r) => String(r.id)} tools={false} pageSizeOptions={[10, 25, 50, 100]} emptyMessage="No employees found" />
    </>
  );
}
