import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import { PageHeader } from '../../../components/PageHeader';
import { useConfirm } from '../../../components/ConfirmDialog';
import { Input } from '../../../components/FormField';
import { tripsheetsApi } from '../../../api/tripsheets';
import { vehiclesApi } from '../../../api/vehicles';
import { errorMessage } from '../../../api/http';
import type { TripWithParcel } from '../../../types/tripsheet';
import { todayYmd } from '../../../utils/dates';
import { notify } from '../../../utils/notify';
import { PlainTable, type PlainColumn } from '../../masters/components';
import '../components/tripsheets.css';

type Line = TripWithParcel;

/** view_vehicle_all_parcel: one vehicle's parcels for a date range (today by default). */
export function TripsheetVehiclePage() {
  const { id } = useParams();
  const vehicleId = Number(id);
  const navigate = useNavigate();
  const confirm = useConfirm();
  const today = todayYmd();
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(today);
  const [range, setRange] = useState({ from: today, to: today });
  const [vehicleNo, setVehicleNo] = useState('');
  const [lines, setLines] = useState<Line[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { vehiclesApi.get(vehicleId).then((v) => setVehicleNo(v.vehicleNo), () => setVehicleNo('')); }, [vehicleId]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setLines((await tripsheetsApi.byVehicle(vehicleId, range.from, range.to)).rows);
    } catch (e) {
      setLines([]);
      setError(errorMessage(e, 'Could not load tripsheets'));
    } finally { setLoading(false); }
  }, [vehicleId, range]);
  useEffect(() => { void load(); }, [load]);

  const remove = async (line: Line) => {
    const ok = await confirm({ title: 'do you want to delete...?', confirmLabel: 'OK', cancelLabel: 'Cancel', danger: true });
    if (!ok) return;
    try { await tripsheetsApi.cancel(line.id); } catch (e) { notify.error(errorMessage(e, 'Could not delete')); return; }
    notify.success('Record Deleted..');
    navigate('/tripsheets');
  };

  const columns: PlainColumn<Line>[] = [
    { header: 'LR no', cell: (l) => l.parcel.id },
    { header: 'Client Name', cell: (l) => l.parcel.consignorName },
    { header: 'From Address', cell: (l) => l.parcel.consignorAddress },
    { header: 'Consignee Name', cell: (l) => l.parcel.consigneeName },
    { header: 'To Address', cell: (l) => l.parcel.toCity },
    // The legacy page labels this column Parcel Date but prints the tripsheet's assigned date.
    { header: 'Parcel Date', cell: (l) => l.assignedDate },
    { header: 'No Of Packages', cell: (l) => l.parcel.noOfPackage },
    { header: 'Total Amount', cell: (l) => l.parcel.total },
    {
      header: 'Action',
      cell: (l) => (
        <button type="button" className="btn btn--sm btn--icon btn--ghost trip-actions__delete" aria-label={`Delete ${l.parcel.id}`} title="Delete" onClick={() => void remove(l)}>
          <Trash2 size={16} aria-hidden="true" />
        </button>
      ),
    },
  ];

  const apply = (e: FormEvent) => { e.preventDefault(); setRange({ from, to }); };

  return (
    <>
      <PageHeader title="View Tripsheets" />
      <h2 className="trip-title"><span className="trip-title__vehicle">{vehicleNo}</span> Tripsheets</h2>
      <form className="filter-panel filter-bar trip-bar no-print" onSubmit={apply}>
        <div className="field"><label htmlFor="trip-from">From</label><Input id="trip-from" type="date" required value={from} onChange={(e) => setFrom(e.target.value)} /></div>
        <div className="field"><label htmlFor="trip-to">To</label><Input id="trip-to" type="date" required value={to} onChange={(e) => setTo(e.target.value)} /></div>
        <button type="submit" className="btn btn--primary">View Report</button>
      </form>
      <div className="card">
        <PlainTable columns={columns} rows={lines} rowKey={(l) => l.id} loading={loading} error={error} onRetry={() => void load()} emptyMessage="No data available in table" />
      </div>
    </>
  );
}
