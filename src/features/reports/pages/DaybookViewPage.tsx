import { PageHeader } from '../../../components/PageHeader';
import { PrintToolbar } from '../components/PrintToolbar';
import { reportsApi } from '../../../api/reports';
import { useAsync } from '../../../hooks/useAsync';
import { Spinner } from '../../../components/Spinner';
import { LoadError } from '../components/LoadError';
import { Letterhead } from '../components/Letterhead';
import { isNumericHeader } from '../../../components/DataTable/cellFormat';
import { useAutoPrint, useRangeParams } from '../components/useReportData';
import '../components/reports.css';

/** view_all_parcel_report and its print page (`print`): every parcel of the range with the totals in the header rows. */
export function DaybookViewPage({ print = false }: { print?: boolean }) {
  const { from, to } = useRangeParams();
  const { data, error, loading, reload } = useAsync(() => reportsApi.dayBookParcels(from, to), [from, to]);
  useAutoPrint(print && data !== undefined);
  const rows = data?.rows ?? [];
  const totals = data?.totals ?? { count: 0, amount: 0 };

  return (
    <>
      <PageHeader title={print ? 'Print Day Book Report' : 'View Day Book Report'} />
      {print && <PrintToolbar />}
      <div className={print ? 'print-sheet' : 'card'}>
      {print && <Letterhead />}
      {error && <LoadError title="Could not load the day book" message={error.message} onRetry={() => void reload()} />}
      {loading && !data && <Spinner label="Loading report" />}
      {data && (
      <div className="table-wrap">
        <table className="table report-table">
          <thead>
            <tr className="report-title-row"><th colSpan={10}>Parcel List</th></tr>
            <tr className="report-meta"><th colSpan={5}>From : {from}</th><th colSpan={5}>To : {to}</th></tr>
            <tr className="report-meta"><th colSpan={10}>Total Parcels: {totals.count}</th></tr>
            <tr className="report-meta"><th colSpan={10}>Total Amount: {totals.amount}</th></tr>
            <tr>
              {['Parcel Id', 'Parcel Date', 'Material', 'No Of Pkgs', 'Weight', 'Consigner', 'Consignee', 'From Address', 'To Address', 'Total Amt'].map((h) => <th key={h} scope="col" className={isNumericHeader(h) ? 'report-num' : undefined}>{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id}>
                <td className="nowrap">{p.id}</td><td className="nowrap">{p.date}</td><td>{p.material}</td><td className="report-num">{p.noOfPackage}</td><td className="report-num">{p.weight}</td><td>{p.consignorName}</td>
                <td>{p.consigneeName}</td><td>{p.consignorAddress}</td><td>{p.toCity}</td><td className="report-num">{p.total}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      )}
      </div>
    </>
  );
}
