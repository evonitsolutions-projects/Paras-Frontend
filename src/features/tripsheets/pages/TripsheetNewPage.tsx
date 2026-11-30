import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../../../components/PageHeader';
import { Card } from '../../../components/Card';
import { Input, Select } from '../../../components/FormField';
import { parcelsApi } from '../../../api/parcels';
import { tripsheetsApi } from '../../../api/tripsheets';
import { vehiclesApi } from '../../../api/vehicles';
import { errorMessage } from '../../../api/http';
import type { Parcel } from '../../../types/parcel';
import type { Vehicle } from '../../../types/vehicle';
import { todayYmd } from '../../../utils/dates';
import { notify } from '../../../utils/notify';
import { PlainTable, useSubmitting, type PlainColumn } from '../../masters/components';
import { parcelColumns } from '../components/parcelColumns';
import '../components/tripsheets.css';

const num = (s: FormDataEntryValue | null) => Number.parseFloat(String(s ?? '')) || 0;
const text = (fd: FormData, k: string) => String(fd.get(k) ?? '').trim();

/** add_tripsheet: reached from the Day Book. One form wraps the trip fields and the unassigned-parcel table. */
export function TripsheetNewPage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [parcels, setParcels] = useState<Parcel[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formKey, setFormKey] = useState(0);
  const { submitting, guard } = useSubmitting();

  const loadParcels = useCallback(async () => {
    setLoading(true);
    setError(null);
    try { setParcels(await parcelsApi.unassigned()); } catch (e) { setError(errorMessage(e, 'Could not load parcels')); } finally { setLoading(false); }
  }, []);
  useEffect(() => {
    void loadParcels();
    vehiclesApi.available().then(setVehicles, (e: unknown) => notify.error(errorMessage(e, 'Could not load vehicles')));
  }, [loadParcels]);

  const submit = async (form: HTMLFormElement) => {
    const fd = new FormData(form);
    const parcelIds = fd.getAll('parcel_id').map(Number);
    if (parcelIds.length === 0) { notify.error('Please select at least one parcel'); return; }
    let assigned: number[];
    try {
      ({ assigned } = await tripsheetsApi.assign({
        vehicleId: Number(fd.get('vehicle_id')), parcelIds, assignedDate: text(fd, 'date'), driverName: text(fd, 'driver'),
        hamali1: text(fd, 'hamali'), hamali2: text(fd, 'hamali1'), diesel: num(fd.get('diesel')), toll: num(fd.get('toll')), hamaliCharge: num(fd.get('hcharge')),
      }));
    } catch (err) {
      notify.error(errorMessage(err, 'Could not assign parcels'));
      return;
    }
    // The legacy page alerts once per parcel; one message for the whole batch is the intended behaviour.
    // Parcels another user put on a trip meanwhile are skipped by the backend.
    if (assigned.length === 0) notify.error('The selected parcels are already on a trip');
    else notify.success('Parcel Assigned To Trip..');
    setFormKey((k) => k + 1);
    await loadParcels();
  };

  const columns: PlainColumn<Parcel>[] = [
    ...parcelColumns(),
    { header: 'Action', cell: (p) => <input type="checkbox" name="parcel_id" value={p.id} aria-label={`Select ${p.id}`} /> },
  ];

  return (
    <>
      <PageHeader title="Assign Parcels To Vehicle" />
      <Card>
        <form key={formKey} className="trip-form" aria-label="Assign Parcels To Vehicle" onSubmit={(e) => { e.preventDefault(); const f = e.currentTarget; void guard(() => submit(f)); }}>
          <div className="form-grid">
            <Select name="vehicle_id" aria-label="Select Vehicle" required defaultValue="">
              <option value="">Select Vehicle</option>
              {vehicles.map((v) => <option key={v.id} value={v.id}>{`${v.vehicleNo}:${v.type}`}</option>)}
            </Select>
            <Input name="driver" placeholder="Driver Name" aria-label="Driver Name" required />
            <Input name="hamali" placeholder="hamali Name1" aria-label="hamali Name1" />
            <Input name="hamali1" placeholder="hamali Name2" aria-label="hamali Name2" />
            <Input name="diesel" placeholder="Diesel Charges" aria-label="Diesel Charges" inputMode="decimal" required />
            <Input name="toll" placeholder="Toll Charges" aria-label="Toll Charges" inputMode="decimal" />
            <Input name="hcharge" placeholder="hamali Charges" aria-label="hamali Charges" inputMode="decimal" required />
            <Input name="date" type="date" aria-label="Trip date" required defaultValue={todayYmd()} />
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn--primary" disabled={submitting}>Assign</button>
            <button type="reset" className="btn btn--danger">Cancel</button>
            <Link to="/tripsheets/print" target="_blank" rel="noopener" className="btn">Print</Link>
          </div>
          <div className="trip-scroll">
            <PlainTable columns={columns} rows={parcels} rowKey={(p) => p.id} loading={loading} error={error} onRetry={() => void loadParcels()} emptyMessage="No unassigned parcels" />
          </div>
        </form>
      </Card>
    </>
  );
}
