import { useState } from 'react';
import { PageHeader } from '../../../components/PageHeader';
import { reportsApi } from '../../../api/reports';
import { errorMessage } from '../../../api/http';
import type { CrossReport } from '../../../types/report';
import { notify } from '../../../utils/notify';
import { ConsignorSearch } from '../components/ConsignorSearch';
import { Letterhead } from '../components/Letterhead';
import '../components/reports.css';

const HEADERS = ['C.ID', 'Invoice No', 'Parcel Date', 'Cust.Name', 'From', 'Consignee.Name', 'TO', 'cross Amount'];

/** cross_report: one consignor's cross amounts in a date range; Excel downloads the backend's cross report.xls, PDF = browser print. */
export function CrossReportPage() {
  const [exporting, setExporting] = useState(false);
  const excel = async (r: CrossReport | null) => {
    if (!r) { notify.error('No record'); return; }
    setExporting(true);
    try { await reportsApi.crossExport(r.name, r.from, r.to); } catch (e) { notify.error(errorMessage(e, 'Could not export the report')); } finally { setExporting(false); }
  };
  return (
    <>
      <PageHeader title="Individual cross Report" />
      <ConsignorSearch
        find={reportsApi.cross}
        actions={(r) => (
          <>
            <button type="button" className="btn" disabled={exporting} onClick={() => void excel(r)}>Excel</button>
            <button type="button" className="btn" onClick={() => window.print()}>PDF</button>
          </>
        )}
      >
        {({ rows, from, to, total }) => (
          <>
            <Letterhead printOnly />
            <div className="card table-card"><div className="table-wrap">
              <table className="table report-table">
                <thead><tr>{HEADERS.map((h, i) => <th key={h} scope="col" className={i === HEADERS.length - 1 ? 'report-num' : undefined}>{h}</th>)}</tr></thead>
                <tbody>
                  {rows.map((p) => (
                    <tr key={p.id}>
                      <td>{p.id}</td><td>{p.invoice}</td><td>{p.date}</td><td>{p.consignorName}</td><td>{p.fromCity}</td>
                      <td>{p.consigneeName}</td><td>{p.toCity}</td><td className="report-num">{p.crossAmount}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="report-meta"><th colSpan={4}>From : {from}</th><th colSpan={4}>To : {to}</th></tr>
                  <tr className="report-meta"><th colSpan={8}>Total Amount: Rs. {total}</th></tr>
                </tfoot>
              </table>
            </div></div>
          </>
        )}
      </ConsignorSearch>
    </>
  );
}
