import { PageHeader } from '../../../components/PageHeader';
import { reportsApi } from '../../../api/reports';
import { ConsignorSearch } from '../components/ConsignorSearch';
import { Letterhead } from '../components/Letterhead';
import '../components/reports.css';

const HEADERS = ['C.ID', 'Invoice No', 'Cust.Name', 'Consignee Name', 'To Address', 'Date', 'No.Pkgs', 'Total Amount(Rs.)', 'Amount Paid(Rs.)', 'Amount To Pay(Rs.)'];

/** individual_report: one consignor's parcels in a date range with paid / to pay totals (from the backend); PDF = browser print. */
export function IndividualReportPage() {
  return (
    <>
      <PageHeader title="Individual Parcel Report" />
      <ConsignorSearch
        find={reportsApi.individual}
        actions={<button type="button" className="btn" onClick={() => window.print()}>PDF</button>}
      >
        {({ rows, from, to, totals: t }) => {
          const meta = (text: string) => <tr className="report-meta"><th colSpan={HEADERS.length}>{text}</th></tr>;
          return (
            <>
              <Letterhead printOnly />
              <div className="card table-card"><div className="table-wrap">
                <table className="table report-table">
                  <thead><tr>{HEADERS.map((h, i) => <th key={h} scope="col" className={i >= 7 ? 'report-num' : undefined}>{h}</th>)}</tr></thead>
                  <tbody>
                    {rows.map((p) => (
                      <tr key={p.id}>
                        <td>{p.id}</td><td>{p.invoice}</td><td>{p.consignorName}</td><td>{p.consigneeName}</td><td>{p.toCity}</td><td>{p.date}</td>
                        <td className="nowrap">{p.noOfPackage}</td><td className="report-num">{p.total}</td>
                        <td className="report-num">{p.statusOfAmount === 2 ? p.total : '-'}</td>
                        <td className="report-num">{p.statusOfAmount === 1 ? p.total : '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="report-meta"><th colSpan={5}>From : {from}</th><th colSpan={5}>To : {to}</th></tr>
                    {meta(`Total Parcels: ${t.parcels}`)}
                    {meta(`Total Pkgs: ${t.packages}`)}
                    {meta(`Total Amount: Rs. ${t.amount}`)}
                    {meta(`Total Amount Paid: Rs. ${t.paid}`)}
                    {meta(`Total Amount To Pay: Rs. ${t.toPay}`)}
                  </tfoot>
                </table>
              </div></div>
            </>
          );
        }}
      </ConsignorSearch>
    </>
  );
}
