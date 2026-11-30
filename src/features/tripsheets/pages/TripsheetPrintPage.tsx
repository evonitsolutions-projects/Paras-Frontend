import { useEffect, useRef, useState } from 'react';
import { PageHeader } from '../../../components/PageHeader';
import { PrintArea } from '../../../components/PrintArea';
import { parcelsApi } from '../../../api/parcels';
import type { Parcel } from '../../../types/parcel';
import { errorMessage } from '../../../api/http';
import { PlainTable } from '../../masters/components';
import { parcelColumns } from '../components/parcelColumns';
import '../components/tripsheets.css';

/** trip_to_vehicle_print: every currently unassigned parcel, printed as soon as it is on screen. */
export function TripsheetPrintPage() {
  const [rows, setRows] = useState<Parcel[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const printed = useRef(false);

  useEffect(() => {
    parcelsApi.unassigned().then(setRows, (e: unknown) => setError(errorMessage(e, 'Could not load parcels')));
  }, []);
  useEffect(() => {
    if (rows === null || printed.current) return;
    printed.current = true;
    window.print();
  }, [rows]);

  return (
    <>
      <PageHeader title="Print Tripsheet" />
      <PrintArea title="Tripsheet">
        <PlainTable columns={parcelColumns()} rows={rows ?? []} rowKey={(p) => p.id} loading={rows === null && !error} error={error} emptyMessage="No unassigned parcels" />
      </PrintArea>
    </>
  );
}
