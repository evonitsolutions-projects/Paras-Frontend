import { useParams } from 'react-router-dom';
import { PageHeader } from '../../../components/PageHeader';
import { PrintToolbar } from '../components/PrintToolbar';
import { EmptyState } from '../../../components/EmptyState';
import { Spinner } from '../../../components/Spinner';
import { reportsApi } from '../../../api/reports';
import { isApiError } from '../../../api/http';
import { useAsync } from '../../../hooks/useAsync';
import { LoadError } from '../components/LoadError';
import { Letterhead } from '../components/Letterhead';
import { TripTable } from '../components/TripTable';
import { useAutoPrint, useRangeParams } from '../components/useReportData';
import '../components/reports.css';

const COLS = 10;
const GOODS = 'The Goods Loaded Before me Good And Sound Condition.';

/** view_all_tripsheet_report1 (screen, with Edit) and view_all_tripsheet_report_print1 (`print`, letterhead + summary block). */
export function TripsheetDetailPage({ print = false }: { print?: boolean }) {
  const { vehicleId } = useParams();
  const { from, to } = useRangeParams();
  const id = Number(vehicleId);
  const valid = Number.isInteger(id) && id > 0;
  const { data: d, error, reload } = useAsync(() => (valid ? reportsApi.tripDetail(id, from, to) : Promise.resolve(undefined)), [id, from, to]);
  useAutoPrint(print && d !== undefined);
  const title = print ? 'Print Tripsheet Report' : 'View Tripsheets Report';

  if (!valid || isApiError(error, 404)) return <><PageHeader title={title} /><EmptyState title="Vehicle not found" /></>;
  if (error) return <><PageHeader title={title} /><LoadError title="Could not load the tripsheet" message={error.message} onRetry={() => void reload()} /></>;
  if (!d) return <><PageHeader title={title} /><Spinner label="Loading report" /></>;

  const h = d.header;
  const top = (
    <>
      <tr className="report-title-row"><th colSpan={COLS + (print ? 0 : 1)}>Tripsheet Report</th></tr>
      <tr className="report-meta"><th colSpan={5}>From: {from}</th><th colSpan={COLS + (print ? 0 : 1) - 5}>To: {to}</th></tr>
    </>
  );
  const tfoot = (
    <tfoot>
      <tr>
        <td colSpan={5}>{GOODS}</td>
        <td>{print ? 'Total' : 'cross Amount'}</td>
        <td className="report-num">{d.crossTotal}</td>
        <td className="report-num">{d.paidTotal}</td>
        <td className="report-num">{d.toPayTotal}</td>
        <td colSpan={print ? 1 : 2}>{print ? '' : `Total: ${d.total}`}</td>
      </tr>
    </tfoot>
  );

  return (
    <>
      <PageHeader title={title} />
      {print && <PrintToolbar />}
      <div className={print ? 'print-sheet' : 'card trip-card'}>
      {print && <Letterhead subtitle="Parcel Service" />}
      <div className="trip-head">
        <div>Vehicle No:- {h.vehicleNo}</div><div>Owner:- {h.owner}</div><div>Driver:- {h.driver}</div>
        <div>Hamali1:- {h.hamali1}</div><div>Hamali2:- {h.hamali2}</div>
      </div>
      <TripTable lines={d.lines} edit={!print} top={top} tfoot={tfoot} />
      {print && (
        <dl className="trip-summary stat-strip">
          <div><dt>Paid:-</dt><dd>{d.paidTotal}</dd></div>
          <div><dt>To Pay:-</dt><dd>{d.toPayTotal}</dd></div>
          <div><dt>Paid + To Pay:-</dt><dd>{d.total}</dd></div>
          <div><dt>Hamali:-</dt><dd>{h.hamaliCharge}</dd></div>
          <div><dt>Diesel Charge:-</dt><dd>{h.diesel}</dd></div>
          <div><dt>Hamali + Diesel:-</dt><dd>{d.hamaliDiesel}</dd></div>
          <div><dt>Cross charge:-</dt><dd>{d.crossTotal}</dd></div>
          <div><dt>Toll tax:-</dt><dd>{h.toll}</dd></div>
          <div><dt>cross + Toll:-</dt><dd>{d.crossToll}</dd></div>
          <div className="trip-summary__main stat-strip__main"><dt>Main Total:-</dt><dd>{d.mainTotal}</dd></div>
        </dl>
      )}
      {print && <p className="trip-summary__sign">PARAS SIGNATURE</p>}
      </div>
    </>
  );
}
