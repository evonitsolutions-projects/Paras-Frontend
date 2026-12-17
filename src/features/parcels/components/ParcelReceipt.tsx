import { Fragment } from 'react';
import type { Parcel } from '../../../types/parcel';
import { FIXED_CHARGE } from '../../../utils/calcParcelTotal';
import { packageCount, splitSlots } from '../../../utils/parcelSlots';
import logo from '../../../assets/paras-logo.png';
import { QrCode } from './QrCode';

const ROUTE = 'H.Bagewadi, M.K.Hubli, Itagi cross, Kittur, Haliyal, Khanapur, Nandgad, Bidi, Linganmath, Kakkeri, Bailhongal, Alanavar, Nesargi,Yaragatti,Munavalli.';
const TERMS = "T&C: 1)All Consignment are carried entirely at owner's risk. Consignment should take out their own insurance. 2)The Company is not responsible for the content of package and delivered in the same apparent condition in which they are tendered by or dispatched by the consigner. 3)The company is not responsible for loss or damage delay to goods by breakage, leakage, evaporate, theft, road and whether condition, strikes, look out riots,civil or political disturbance. 4)Dangerous & inflammable goods will not be carried and consignor must correctly describe and declare the goods before loading.(For PARAS ROADLINES)";

const statusText = (s: number) => (s === 1 ? 'To Pay' : s === 2 ? 'Paid' : 'Due');

/** One p1.php copy. Amounts are printed raw, like the legacy receipt. */
function Copy({ parcel: p }: { parcel: Parcel }) {
  const materials = splitSlots(p.material);
  const packages = splitSlots(p.noOfPackage);
  // Unused charges print blank, like the paper receipt (freight, service tax and the total always show).
  const blank0 = (n: number): string | number => (n === 0 ? '' : n);
  const rows: [string, string | number, boolean?][] = [
    ['freight charges:', p.freight],
    ['Hamali:', blank0(p.hamali)],
    ['Service tax:', FIXED_CHARGE],
    ['cross Amount', blank0(p.crossAmount)],
    ['other charges:', blank0(p.otherCharges)],
    ['Total Amount:', p.total],
    ['Status Of Amount', statusText(p.statusOfAmount), true],
  ];
  return (
    <article className="parcel-receipt" aria-label="Lorry receipt">
      <header className="parcel-receipt__head">
        <div className="parcel-receipt__brand">
          <img src={logo} alt="" className="parcel-receipt__logo" />
          <div>
            <h2>PARAS ROADLINES</h2>
            <div>GSTIN: 29DLJPP1094Q1Z4</div>
          </div>
        </div>
        <QrCode text={JSON.stringify({ Lr: String(p.id), isOnline: 1 })} />
        <div className="parcel-receipt__addr">
          <div>Shop NO.9/10, Karanjimath Complex,Raviwar Peth,Belgavi</div>
          <div>Mobile Number :- 9148598355, 9945390155</div>
        </div>
      </header>
      <div className="parcel-receipt__parties">
        <div>
          <p><strong>{`LR No: 24/${p.id}${p.invoice ? `, Invoice: ${p.invoice}` : ''}, PH: ${p.consignorPhone}`}</strong></p>
          <p><strong>{`From: ${p.fromCity}`}</strong></p>
          <p><strong>{`Consignor: ${p.consignorName}`}</strong></p>
        </div>
        <div>
          <p><strong>{`Date: ${p.date}, PH: ${p.consigneePhone}`}</strong></p>
          <p><strong>{`To: ${p.toCity}`}</strong></p>
          <p><strong>{`Consignee: ${p.consigneeName}`}</strong></p>
        </div>
      </div>
      <table>
        <thead>
          <tr><th scope="col">Daily Service</th><th scope="col">Material</th><th scope="col">No Pkgs</th><th scope="col">Rate</th><th scope="col">Rs.</th></tr>
        </thead>
        <tbody>
          {rows.map(([label, value, bold], i) => (
            <tr key={label}>
              {i === 0 && (
                <>
                  <td rowSpan={rows.length} className="parcel-receipt__route">{ROUTE}</td>
                  <td rowSpan={rows.length} className="parcel-receipt__slots">
                    {materials.map((m, k) => <div key={k}>{m || ' '}</div>)}
                    <div>&nbsp;</div><div>&nbsp;</div>
                    <strong>Total:</strong>
                  </td>
                  <td rowSpan={rows.length} className="parcel-receipt__slots">
                    {packages.map((m, k) => <div key={k}>{m || ' '}</div>)}
                    <div>&nbsp;</div><div>&nbsp;</div>
                    <strong data-testid="pkg-total">{packageCount(p.noOfPackage)}</strong>
                  </td>
                </>
              )}
              <td>{label}</td>
              <td>{bold ? <strong>{value}</strong> : value}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="parcel-receipt__terms"><strong>{TERMS}</strong></p>
      <hr />
      <div className="parcel-receipt__foot">
        <u><strong>*Note: Any Querries should Be Resolved With In Three Working Days</strong></u>
        <strong>Consignee Signature:...........</strong>
      </div>
    </article>
  );
}

/** p1.php: the same receipt three times down the page, cut lines between the copies. */
export function ParcelReceipt({ parcel }: { parcel: Parcel }) {
  return (
    <div className="parcel-receipts">
      {[0, 1, 2].map((i) => (
        <Fragment key={i}>
          <Copy parcel={parcel} />
          {i < 2 && <div className="parcel-receipts__cut" aria-hidden="false">--x--x--</div>}
        </Fragment>
      ))}
    </div>
  );
}
