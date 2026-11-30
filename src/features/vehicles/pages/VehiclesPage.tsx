import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Pencil, Trash2 } from 'lucide-react';
import type { ColumnDef } from '@tanstack/react-table';
import { PageHeader } from '../../../components/PageHeader';
import { DataTable } from '../../../components/DataTable';
import { useConfirm } from '../../../components/ConfirmDialog';
import { Input } from '../../../components/FormField';
import { vehiclesApi } from '../../../api/vehicles';
import type { Vehicle } from '../../../types/vehicle';
import { notify } from '../../../utils/notify';
import { errorMessage } from '../../../api/http';
import { LoadError } from '../../hr/components/LoadError';
import '../components/vehicles.css';

export function VehiclesPage() {
  const confirm = useConfirm();
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [range, setRange] = useState({ from: '', to: '' });
  const [rows, setRows] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // "View Report": register_date BETWEEN from AND to on the server; a blank bound is open-ended.
  const load = useCallback(async () => {
    setLoading(true);
    try {
      setRows(await vehiclesApi.list(range));
      setError('');
    } catch (e) {
      const message = errorMessage(e, 'Could not load vehicles');
      setError(message);
      notify.error(message);
    } finally { setLoading(false); }
  }, [range]);
  useEffect(() => { void load(); }, [load]);

  const remove = useCallback(async (v: Vehicle) => {
    const ok = await confirm({ title: "Delete Vehicle Detail's", message: 'Do You Want To Delete This Data ?', confirmLabel: 'Yes. Delete Data', cancelLabel: 'No', danger: true });
    if (!ok) return;
    try { await vehiclesApi.remove(v.id); } catch (e) { notify.error(errorMessage(e, 'Could not delete vehicle')); return; }
    await load();
  }, [confirm, load]);

  const columns = useMemo<ColumnDef<Vehicle, any>[]>(() => [ // eslint-disable-line @typescript-eslint/no-explicit-any
    { accessorKey: 'id', header: 'Sr.No' },
    { accessorKey: 'vehicleNo', header: 'Vehicle. No' },
    { accessorKey: 'type', header: 'Vehicle Type' },
    { accessorKey: 'chesisNo', header: 'Chesis No' },
    { accessorKey: 'ownerName', header: 'Owner Name' },
    { accessorKey: 'brand', header: 'Brand' },
    { accessorKey: 'mobile', header: 'Contact' },
    { accessorKey: 'registerDate', header: 'Reg. Date' },
    { accessorKey: 'capacity', header: 'Capacity' },
    {
      id: 'actions', header: 'Action', enableSorting: false,
      cell: ({ row }) => {
        const v = row.original;
        return (
          <div className="vehicle-actions">
            <Link className="btn btn--sm btn--icon" aria-label={`Edit ${v.vehicleNo}`} title="Edit" to={`/vehicles/${v.id}/edit`}><Pencil size={16} aria-hidden="true" /></Link>
            <button type="button" className="btn btn--sm btn--icon btn--ghost vehicle-actions__delete" aria-label={`Delete ${v.vehicleNo}`} title="Delete" onClick={() => void remove(v)}><Trash2 size={16} aria-hidden="true" /></button>
          </div>
        );
      },
    },
  ], [remove]);

  const apply = (e: FormEvent) => { e.preventDefault(); setRange({ from, to }); };

  return (
    <>
      <PageHeader title="Vehical List" actions={<Link to="/vehicles/new" className="btn btn--primary">+ Add New Vehicle</Link>} />
      <form className="filter-panel filter-bar no-print" onSubmit={apply}>
        <div className="field"><label htmlFor="vehicle-from">From</label><Input id="vehicle-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></div>
        <div className="field"><label htmlFor="vehicle-to">To</label><Input id="vehicle-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} /></div>
        <button type="submit" className="btn btn--primary">View Report</button>
      </form>
      {error && <LoadError message={error} onRetry={() => void load()} />}
      <DataTable<Vehicle> columns={columns} data={rows} loading={loading} getRowId={(r) => String(r.id)} tools={false} emptyMessage="No data available in table" />
    </>
  );
}
