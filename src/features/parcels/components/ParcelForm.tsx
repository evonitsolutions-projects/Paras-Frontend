import { useId, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Card } from '../../../components/Card';
import { Input, Select } from '../../../components/FormField';
import type { Customer } from '../../../types/masters';
import type { useCustomerSuggest } from './useCustomerSuggest';
import type { Parcel, ParcelInput, PaymentStatus } from '../../../types/parcel';
import { FIXED_CHARGE, calcAmtPending, calcParcelTotal } from '../../../utils/calcParcelTotal';
import { SLOTS, joinSlots, splitSlots } from '../../../utils/parcelSlots';
import { todayYmd } from '../../../utils/dates';

type Mode = 'add' | 'update';

interface Values {
  date: string;
  consignorName: string; consignorPhone: string; consignorPhone1: string; consignorAddress: string; fromCity: string; invoice: string;
  consigneeName: string; consigneePhone: string; consigneePhone1: string; toCity: string;
  materials: string[]; packages: string[];
  description: string; weight: string;
  freight: string; hamali: string; crossAmount: string; otherCharges: string;
  total: string; pending: string; amtPaid: string;
  status: string;
}

const blank = (): Values => ({
  date: todayYmd(),
  consignorName: '', consignorPhone: '', consignorPhone1: '', consignorAddress: '', fromCity: 'Belgaum', invoice: '',
  consigneeName: '', consigneePhone: '', consigneePhone1: '', toCity: '',
  materials: Array(SLOTS).fill(''), packages: Array(SLOTS).fill(''),
  description: '', weight: '', freight: '', hamali: '', crossAmount: '', otherCharges: '',
  total: '', pending: '', amtPaid: '', status: '',
});

const fromParcel = (p: Parcel): Values => ({
  date: p.date,
  consignorName: p.consignorName, consignorPhone: p.consignorPhone, consignorPhone1: p.consignorPhone1, consignorAddress: p.consignorAddress, fromCity: p.fromCity, invoice: p.invoice,
  consigneeName: p.consigneeName, consigneePhone: p.consigneePhone, consigneePhone1: p.consigneePhone1, toCity: p.toCity,
  materials: splitSlots(p.material), packages: splitSlots(p.noOfPackage),
  description: p.description, weight: p.weight,
  freight: String(p.freight), hamali: String(p.hamali), crossAmount: String(p.crossAmount), otherCharges: String(p.otherCharges),
  total: String(p.total), pending: String(p.amtPending), amtPaid: String(p.amtPaid),
  status: String(p.statusOfAmount),
});

const num = (s: string) => Number.parseFloat(s) || 0;

const toInput = (v: Values): ParcelInput => ({
  date: v.date,
  consignorName: v.consignorName.trim(), consignorPhone: v.consignorPhone, consignorPhone1: v.consignorPhone1, consignorAddress: v.consignorAddress, fromCity: v.fromCity,
  consigneeName: v.consigneeName.trim(), consigneePhone: v.consigneePhone, consigneePhone1: v.consigneePhone1, toCity: v.toCity,
  invoice: v.invoice, material: joinSlots(v.materials), noOfPackage: joinSlots(v.packages),
  description: v.description, weight: v.weight,
  freight: num(v.freight), hamali: num(v.hamali), crossAmount: num(v.crossAmount), otherCharges: num(v.otherCharges),
  amtPaid: num(v.amtPaid), statusOfAmount: Number(v.status) as PaymentStatus,
});

/** Keeps first-seen order, drops repeats and blanks. */
const options = (lead: string[], names: string[]) => [...new Set([...lead, ...names])].filter(Boolean);

interface Props {
  mode: Mode;
  /** Update only: the stored parcel to prefill from. */
  parcel?: Parcel;
  cities: string[];
  materials: string[];
  /** Member names for the consignor/consignee datalist plus the search_reg lookup (owned by the page so it can reload them). */
  customers: Pick<ReturnType<typeof useCustomerSuggest>, 'names' | 'lookup'>;
  onSubmit: (input: ParcelInput) => Promise<void>;
}

/**
 * add_parcel / update_parcel. Tab follows the DOM order and skips the three read-only fields (Service, Total, Pending);
 * Enter submits, as in the legacy form (it has no Enter-to-next-field handling). As in the legacy screen there are no visible labels: the placeholder is the label
 * (each control also carries an aria-label so it stays reachable for assistive tech).
 */
export function ParcelForm({ mode, parcel, cities, materials, customers, onSubmit }: Props) {
  const update = mode === 'update';
  const [v, setV] = useState<Values>(() => (parcel ? fromParcel(parcel) : blank()));
  const listId = useId();
  const { names, lookup } = customers;

  const set = (patch: Partial<Values>) => setV((cur) => ({ ...cur, ...patch }));
  const text = (key: keyof Values) => ({ value: v[key] as string, onChange: (e: { target: { value: string } }) => set({ [key]: e.target.value }) });
  const slot = (key: 'materials' | 'packages', i: number) => (value: string) =>
    setV((cur) => ({ ...cur, [key]: cur[key].map((x, k) => (k === i ? value : x)) }));

  // total = freight + hamali + cross + other + 10, recalculated when one of those four is typed.
  const charge = (key: 'freight' | 'hamali' | 'crossAmount' | 'otherCharges') => ({
    value: v[key],
    onChange: (e: { target: { value: string } }) =>
      setV((cur) => {
        const next = { ...cur, [key]: e.target.value };
        const total = calcParcelTotal({ freight: num(next.freight), hamali: num(next.hamali), crossAmount: num(next.crossAmount), otherCharges: num(next.otherCharges) });
        return { ...next, total: String(total), pending: next.amtPaid === '' ? next.pending : String(calcAmtPending(total, num(next.amtPaid))) };
      }),
  });
  const paid = (value: string) => setV((cur) => ({ ...cur, amtPaid: value, pending: value === '' ? '' : String(calcAmtPending(num(cur.total), num(value))) }));

  const digits = (key: 'consignorPhone' | 'consignorPhone1') => ({
    ...text(key),
    onKeyPress: (e: React.KeyboardEvent) => { if (!/[0-9]/.test(e.key)) e.preventDefault(); },
  });

  // search_reg.php: the customer with that exact name (via /lookup) gives its phones (and, for the consignor, address).
  // The fill only applies while the field still holds that name.
  const fillConsignor = (name: string) => {
    set({ consignorName: name });
    lookup(name, (c: Customer) => setV((cur) => (cur.consignorName !== name ? cur
      : { ...cur, consignorPhone: c.phone, consignorPhone1: c.phone1, consignorAddress: `${c.landmark} ${c.city}` })));
  };
  const fillConsignee = (name: string) => {
    set({ consigneeName: name });
    lookup(name, (c: Customer) => setV((cur) => (cur.consigneeName !== name ? cur : { ...cur, consigneePhone: c.phone, consigneePhone1: c.phone1 })));
  };

  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try { await onSubmit(toInput(v)); } finally { setBusy(false); }
  };

  const pendingClass = v.pending === '' ? '' : num(v.pending) < 0 ? 'parcel-pending--bad' : 'parcel-pending--ok';
  const fromOptions = options(update ? [v.fromCity] : ['Belgaum'], cities);
  const toOptions = options(update ? [v.toCity] : [], cities);

  return (
    <Card>
      <form aria-label="Parcel" className="parcel-form" onSubmit={(e) => void submit(e)}>
        <datalist id={listId}>{names.map((n) => <option key={n} value={n} />)}</datalist>

        <section className="form-section">
          <h2 className="form-section__title">Consignor Details</h2>
          <div className="form-grid">
            <Input fieldClassName="span-4" aria-label="Consignor name" placeholder="Client Name.." list={listId} required autoFocus={!update} value={v.consignorName} onChange={(e) => fillConsignor(e.target.value)} />
            <Input fieldClassName="span-2" aria-label="Consignor Mobile1" placeholder="Mobile1" pattern="[0-9]{10}" maxLength={10} {...digits('consignorPhone')} />
            <Input fieldClassName="span-2" aria-label="Consignor Mobile2" placeholder="Mobile2" pattern="[0-9]{10}" maxLength={10} {...digits('consignorPhone1')} />
            <Input fieldClassName="span-4" aria-label="Consignor address" placeholder={update ? 'Address' : 'DESTINATION'} {...text('consignorAddress')} />
            <Select fieldClassName="span-4" aria-label="Consignor place" {...text('fromCity')}>
              {fromOptions.map((c) => <option key={c} value={c}>{c}</option>)}
            </Select>
            <Input fieldClassName="span-4" aria-label="Invoice No" placeholder="Invoice No" {...text('invoice')} />
          </div>
        </section>

        <section className="form-section">
          <h2 className="form-section__title">Consignee Details</h2>
          <div className="form-grid">
            <Input fieldClassName="span-4" aria-label="Consignee name" placeholder="Client Name" list={listId} required value={v.consigneeName} onChange={(e) => fillConsignee(e.target.value)} />
            <Input fieldClassName="span-2" aria-label="Consignee Mobile1" placeholder="Mobile1" pattern="[0-9]{10}" maxLength={10} {...text('consigneePhone')} />
            <Input fieldClassName="span-2" aria-label="Consignee Mobile2" placeholder="Mobile2" pattern="[0-9]{10}" maxLength={10} {...text('consigneePhone1')} />
            <Select fieldClassName="span-4" aria-label="Consignee place" {...text('toCity')}>
              {!update && <option value="">Select a state...</option>}
              {toOptions.map((c) => <option key={c} value={c}>{c}</option>)}
            </Select>
          </div>
        </section>

        <section className="form-section">
          <h2 className="form-section__title">Parcels Details</h2>
          <div className="form-grid">
            <Input aria-label="Date" type="date" required={update} {...text('date')} />
            {Array.from({ length: SLOTS }, (_, i) => (
              <div key={i} className="parcel-form__slot">
                <Select aria-label={`Material ${i + 1}`} value={v.materials[i]} onChange={(e) => slot('materials', i)(e.target.value)}>
                  <option value="">Select Material</option>
                  {options([], [...materials, v.materials[i]!]).map((m) => <option key={m} value={m}>{m}</option>)}
                </Select>
                <Input aria-label={`Packages ${i + 1}`} type="number" placeholder="No pkg" value={v.packages[i]} onChange={(e) => slot('packages', i)(e.target.value)} />
              </div>
            ))}
            <Input fieldClassName="span-4" aria-label="Description" placeholder="Description" {...text('description')} />
            <Input fieldClassName="span-2" aria-label="Weight" placeholder="Weight" {...text('weight')} />
            <Input fieldClassName="span-2" aria-label="Freight Charges" type="number" placeholder="Freight Charges" {...charge('freight')} />
            <Input fieldClassName="span-2" aria-label="Hamali" type="number" placeholder="Hamali" {...charge('hamali')} />
            <Input fieldClassName="span-2" aria-label="Service" type="number" placeholder={update ? 'Service charge Rs.10' : 'Service tax Rs.10'} readOnly tabIndex={-1} value={FIXED_CHARGE} />
            <Input fieldClassName="span-2" aria-label="Cross Amount" type="number" placeholder="Cross Charges" {...charge('crossAmount')} />
            <Input fieldClassName="span-2" aria-label="Other Charges" type="number" placeholder="Other Charges" {...charge('otherCharges')} />
            <Input fieldClassName="span-2 parcel-form__total" aria-label="Total Amount" placeholder="Total Amount" readOnly tabIndex={-1} value={v.total} />
            <Input fieldClassName="span-2" aria-label="Amount Pending" className={pendingClass} placeholder="Amount Pending" readOnly tabIndex={-1} value={v.pending} />
            <Input fieldClassName="span-2" aria-label="Amount Paid" placeholder="Amount Paid" inputMode="decimal" value={v.amtPaid} onChange={(e) => paid(e.target.value)} />
            <Select fieldClassName="span-2" aria-label="Status" required {...text('status')}>
              {!update && <option value="">Status Of Amt</option>}
              <option value="1">To Pay</option>
              <option value="2">Paid</option>
            </Select>
          </div>
        </section>

        <div className="form-actions">
          <button type="submit" className="btn btn--primary" disabled={busy}>{update ? 'Update' : 'Submit'}</button>
          {update && <Link to="/parcels" className="btn btn--danger">Back</Link>}
        </div>
      </form>
    </Card>
  );
}
