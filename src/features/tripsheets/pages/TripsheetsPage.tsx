import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../../../components/PageHeader';
import { tripsheetsApi } from '../../../api/tripsheets';
import type { VehicleTripTotal } from '../../../types/tripsheet';
import { errorMessage } from '../../../api/http';
import { PlainTable, type PlainColumn } from '../../masters/components';
import '../components/tripsheets.css';

const columns: PlainColumn<VehicleTripTotal>[] = [
  { header: 'SR.NO', cell: (t) => t.vehicleId },
  { header: 'Vehicle Number', cell: (t) => t.vehicleNo },
  { header: 'Vehicle Type', cell: (t) => t.type },
  { header: 'Vehicle Owner Mobile', cell: (t) => t.ownerMobile },
  { header: 'Total Packages', cell: (t) => t.totalPackages },
  { header: 'Total Amount', cell: (t) => t.totalAmount },
  { header: 'Action', cell: (t) => <Link className="btn btn--sm btn--primary" to={`/tripsheets/vehicle/${t.vehicleId}`}>View</Link> },
];

/** view_tripsheet: one row per vehicle that has parcels on a trip. */
export function TripsheetsPage() {
  const [rows, setRows] = useState<VehicleTripTotal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    tripsheetsApi.vehicleTotals().then(setRows, (e: unknown) => setError(errorMessage(e, 'Could not load tripsheets'))).finally(() => setLoading(false));
  }, []);
  useEffect(load, [load]);

  return (
    <>
      <PageHeader title="Vehicle Tripsheets" />
      <div className="card trip-list-scroll">
        <PlainTable columns={columns} rows={rows} rowKey={(t) => t.vehicleId} loading={loading} error={error} onRetry={load} emptyMessage="No tripsheets yet" />
      </div>
    </>
  );
}
