import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { PageHeader } from '../../../components/PageHeader';
import { DataTable } from '../../../components/DataTable';
import { vehiclesApi } from '../../../api/vehicles';
import { errorMessage } from '../../../api/http';
import type { DocKey, VehicleExpiry } from '../../../types/vehicle';
import { notify } from '../../../utils/notify';
import { DownloadLink } from '../../hr/components/DownloadLink';
import { LoadError } from '../../hr/components/LoadError';
import '../components/vehicles.css';

type ExpiryKey = 'rcEx' | 'insuranceEx' | 'licenseEx' | 'pucEx';

/** An expiry date plus a download link to the matching document (when one is stored). */
const docColumn = (header: string, date: ExpiryKey, file: DocKey): ColumnDef<VehicleExpiry, any> => ({ // eslint-disable-line @typescript-eslint/no-explicit-any
  id: date, header, accessorFn: (v) => v[date],
  cell: ({ row }) => {
    const v = row.original;
    return (
      <span className="expiry-cell">
        <span>{v[date]}</span>
        {v[file] && <DownloadLink href={vehiclesApi.documentUrl(v.id, file)} onDownload={() => vehiclesApi.download(v.id, file)} />}
      </span>
    );
  },
});

/** view_expiry: every vehicle, reached from the dashboard tile. */
export function VehicleExpiryPage() {
  const [rows, setRows] = useState<VehicleExpiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    vehiclesApi.expiry().then(
      (r) => { setRows(r); setError(''); },
      (e: unknown) => { const m = errorMessage(e, 'Could not load vehicles'); setError(m); notify.error(m); },
    ).finally(() => setLoading(false));
  }, []);
  useEffect(load, [load]);

  const columns = useMemo<ColumnDef<VehicleExpiry, any>[]>(() => [ // eslint-disable-line @typescript-eslint/no-explicit-any
    { accessorKey: 'id', header: 'Sr.No' },
    { accessorKey: 'vehicleNo', header: 'Vehicle. No' },
    { accessorKey: 'ownerName', header: 'Owner Name' },
    docColumn('RC Book Expiry', 'rcEx', 'rcBook'),
    docColumn('Insurance Expiry', 'insuranceEx', 'insurance'),
    docColumn('Licence Expiry', 'licenseEx', 'license'),
    docColumn('PUC Expiry', 'pucEx', 'puc'),
  ], []);

  return (
    <>
      <PageHeader title="Expiry Details List" />
      {error && <LoadError message={error} onRetry={load} />}
      <DataTable<VehicleExpiry> columns={columns} data={rows} loading={loading} getRowId={(r) => String(r.id)} tools={false} emptyMessage="No data available in table" />
    </>
  );
}
