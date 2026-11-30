import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Pencil } from 'lucide-react';
import type { Parcel } from '../../../types/parcel';
import type { LineAmounts } from '../../../types/report';
import { decorateCell } from '../../../components/DataTable/cellFormat';
import './reports.css';

/** One report line as the backend sends it: the parcel, its paid / to-pay split and (new destination) Act-Amt. */
export interface ReportLine extends LineAmounts { parcel: Parcel; actAmt?: number }

interface Props {
  lines: ReportLine[];
  /** New Destination Report: extra Act-Amt column. */
  withAct?: boolean;
  /** Tripsheet view: trailing Edit column linking to the parcel form. */
  edit?: boolean;
  /** Rows above the column headers (title, From/To, Destination...). */
  top?: ReactNode;
  tfoot?: ReactNode;
}

const num = 'report-num';

/** The LR table shared by the tripsheet detail, the destination reports and the tripsheet print. */
export function TripTable({ lines, withAct = false, edit = false, top, tfoot }: Props) {
  return (
    <div className="table-wrap">
      <table className="table report-table">
        <thead>
          {top}
          <tr>
            <th scope="col">LR No</th><th scope="col">Items</th><th scope="col">Particular</th><th scope="col">Consignor</th><th scope="col">Consignee</th>
            <th scope="col">To Address</th><th scope="col" className={num}>Cross Amount</th>
            {withAct && <th scope="col" className={num}>Act-Amt</th>}
            <th scope="col" className={num}>Paid</th><th scope="col" className={num}>To Pay</th><th scope="col">status</th>
            {edit && <th scope="col">Edit</th>}
          </tr>
        </thead>
        <tbody>
          {lines.map(({ parcel: p, ...a }, i) => (
            <tr key={`${p.id}-${i}`}>
              <td className="nowrap">{p.id}</td><td className="nowrap">{p.noOfPackage}</td><td>{p.material}</td><td>{p.consignorName}</td><td>{p.consigneeName}</td>
              <td>{p.toCity}</td><td className={num}>{p.crossAmount}</td>
              {withAct && <td className={num}>{a.actAmt ?? 0}</td>}
              <td className={num}>{a.paid}</td><td className={num}>{a.toPay}</td><td>{decorateCell(a.status)}</td>
              {edit && <td><Link className="btn btn--sm btn--icon" to={`/parcels/${p.id}/edit`} aria-label={`Edit ${p.id}`} title="Edit"><Pencil size={16} aria-hidden="true" /></Link></td>}
            </tr>
          ))}
        </tbody>
        {tfoot}
      </table>
    </div>
  );
}
