import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Pencil, Printer, Trash2 } from 'lucide-react';
import type { ColumnDef } from '@tanstack/react-table';
import { PageHeader } from '../../../components/PageHeader';
import { DataTable, useServerTable } from '../../../components/DataTable';
import { useConfirm } from '../../../components/ConfirmDialog';
import { Input, Select } from '../../../components/FormField';
import { useIsManager } from '../../../auth/useAuth';
import { parcelsApi } from '../../../api/parcels';
import { errorMessage } from '../../../api/http';
import type { Parcel } from '../../../types/parcel';
import { todayYmd } from '../../../utils/dates';
import { notify } from '../../../utils/notify';
import { LoadError } from '../../reports/components/LoadError';
import '../components/parcels.css';

const paidAmount = (p: Parcel) => (p.statusOfAmount === 2 ? p.total : 0);
const toPayAmount = (p: Parcel) => (p.statusOfAmount === 1 ? p.total : 0);

export function ParcelsPage() {
  const confirm = useConfirm();
  const today = todayYmd();
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(today);
  const [range, setRange] = useState({ from: today, to: today });
  // A manager starts with only their own parcels and can switch to everyone's.
  const isManager = useIsManager();
  const [scope, setScope] = useState<'mine' | 'all'>('mine');
  // Server-side paging, sort and search (89k rows): the date range applies on Search; a search text overrides it.
  const table = useServerTable(
    (q) => parcelsApi.query({ ...q, from: range.from, to: range.to, ...(isManager ? { scope } : {}) }),
    { pageSize: 25, sort: [{ id: 'id', desc: true }] },
    [range, scope],
  );
  const { reload } = table;

  const remove = useCallback(async (p: Parcel) => {
    const ok = await confirm({ title: 'Delete?', confirmLabel: 'OK', cancelLabel: 'Cancel', danger: true });
    if (!ok) return;
    try {
      await parcelsApi.remove(p.id);
    } catch (e) {
      notify.error(errorMessage(e, 'Cant delete Record.First Delete Record  From Tripsheet..'));
      return;
    }
    notify.success('Record Deleted..');
    reload();
  }, [confirm, reload]);

  const columns = useMemo<ColumnDef<Parcel, any>[]>(() => [ // eslint-disable-line @typescript-eslint/no-explicit-any
    { accessorKey: 'id', header: 'LR NO' },
    { accessorKey: 'date', header: 'Parcel Date' },
    { accessorKey: 'material', header: 'Material' },
    { accessorKey: 'noOfPackage', header: 'No Of Pkgs' },
    { accessorKey: 'weight', header: 'Weight' },
    { accessorKey: 'consignorName', header: 'Consigner' },
    { accessorKey: 'consigneeName', header: 'Consignee' },
    { accessorKey: 'consignorAddress', header: 'From Address' },
    { accessorKey: 'toCity', header: 'To Address' },
    { accessorKey: 'total', header: 'Total Amt' },
    { id: 'paid', header: 'Total Amt Paid', enableSorting: false, accessorFn: paidAmount },
    { id: 'toPay', header: 'Total Amt To Pay', enableSorting: false, accessorFn: toPayAmount },
    ...(isManager ? [{ id: 'addedBy', header: 'Entered By', enableSorting: false, accessorFn: (p: Parcel) => p.addedBy || '-' }] : []),
    { accessorKey: 'statusOfAmount', header: 'Status Of Amt', cell: ({ getValue }) => (getValue<number>() === 1 ? 'To Pay' : 'Paid') },
    {
      id: 'actions', header: 'Action', enableSorting: false,
      cell: ({ row }) => {
        const p = row.original;
        return (
          <div className="parcel-actions">
            {p.mine !== false && <Link className="btn btn--sm btn--icon" aria-label={`Edit ${p.id}`} title="Edit" to={`/parcels/${p.id}/edit`}><Pencil size={16} aria-hidden="true" /></Link>}
            {p.mine !== false && <button type="button" className="btn btn--sm btn--icon btn--ghost parcel-actions__delete" aria-label={`Delete ${p.id}`} title="Delete" onClick={() => void remove(p)}><Trash2 size={16} aria-hidden="true" /></button>}
            <Link className="btn btn--sm btn--icon" aria-label={`Print ${p.id}`} title="Print" to={`/parcels/${p.id}/print`} target="_blank" rel="noopener"><Printer size={16} aria-hidden="true" /></Link>
          </div>
        );
      },
    },
  ], [remove, isManager]);

  return (
    <>
      <PageHeader
        title="Parcel List"
        actions={(
          <div className="btn-row parcel-links">
            <Link className="btn btn--quiet" to="/tripsheets/new">+ Add Trips To Vehicle</Link>
            <Link className="btn btn--quiet" to="/parcels/new">+ Add New Parcel</Link>
            <Link className="btn btn--quiet" to="/tripsheets">- Remove Parcel</Link>
          </div>
        )}
      />
      <div className="filter-panel filter-panel--split no-print">
        <form className="filter-bar parcel-bar" onSubmit={(e) => { e.preventDefault(); setRange({ from, to }); }}>
          <div className="field"><label htmlFor="parcel-from">From</label><Input id="parcel-from" type="date" value={from} max={today} onChange={(e) => setFrom(e.target.value)} /></div>
          <div className="field"><label htmlFor="parcel-to">To</label><Input id="parcel-to" type="date" value={to} max={today} onChange={(e) => setTo(e.target.value)} /></div>
          {isManager && (
            <div className="field">
              <label htmlFor="parcel-scope">Show</label>
              <Select id="parcel-scope" value={scope} onChange={(e) => setScope(e.target.value as 'mine' | 'all')}>
                <option value="mine">My parcels</option>
                <option value="all">All managers</option>
              </Select>
            </div>
          )}
          <button type="submit" className="btn btn--primary">Search</button>
        </form>
        <div className="field parcel-search filter-panel__end">
          <label htmlFor="parcel-search">Search:</label>
          <Input id="parcel-search" type="search" value={table.server.search} onChange={(e) => table.setSearch(e.target.value)} />
        </div>
      </div>
      {table.error && <LoadError title="Could not load parcels" message={table.error.message} onRetry={reload} />}
      <DataTable<Parcel>
        columns={columns} data={table.rows} loading={table.loading} getRowId={(r) => String(r.id)} server={table.server}
        className="parcel-table" searchable={false} tools={false} pageSizeOptions={[10, 25, 50, 100]}
        emptyMessage="No data available in table"
      />
    </>
  );
}
