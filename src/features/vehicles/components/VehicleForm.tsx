import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Card } from '../../../components/Card';
import { Input, Select } from '../../../components/FormField';
import type { AvailableStatus, DocKey, Vehicle, VehicleFiles, VehicleInput, VehicleType } from '../../../types/vehicle';
import { firstOversize, oversizeMessage } from '../../../utils/upload';
import { notify } from '../../../utils/notify';
import './vehicles.css';

interface Props {
  /** Update mode when a vehicle is given: prefilled, documents optional, Save + Back. */
  vehicle?: Vehicle;
  types: VehicleType[];
  /** Resolves once saved or failed (the page shows the outcome); the Save button is disabled meanwhile. */
  onSubmit: (input: VehicleInput, files: VehicleFiles) => Promise<void>;
}

const DOCS = [
  { key: 'rcBook', name: 'rc_book', label: 'RC Book', exName: 'rc_ex', exKey: 'rcEx', exLabel: 'RC Book Expiry' },
  { key: 'license', name: 'license', label: 'License', exName: 'license_ex', exKey: 'licenseEx', exLabel: 'License Expiry' },
  { key: 'insurance', name: 'insurance', label: 'Insurance', exName: 'insurance_ex', exKey: 'insuranceEx', exLabel: 'Insurance Expiry' },
  { key: 'puc', name: 'puc', label: 'Upload PUC', exName: 'puc_ex', exKey: 'pucEx', exLabel: 'PUC Expiry' },
] as const;

const text = (fd: FormData, k: string) => String(fd.get(k) ?? '').trim();

/**
 * add_vehicle / update_vehicle. As in the legacy screen the placeholders are the labels (each control also carries an
 * aria-label). The chosen files are uploaded with the form; on update a document left empty keeps the stored file.
 */
export function VehicleForm({ vehicle, types, onSubmit }: Props) {
  const update = vehicle !== undefined;
  const [type, setType] = useState(vehicle?.type ?? '');
  const [busy, setBusy] = useState(false);
  /** Per document input name: the "file too large" message of the chosen file. */
  const [fileErrors, setFileErrors] = useState<Record<string, string>>({});
  const typeNames = types.map((t) => t.name);
  if (update && vehicle.type && !typeNames.includes(vehicle.type)) typeNames.unshift(vehicle.type);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget;
    const fd = new FormData(form);
    const files: VehicleFiles = {};
    for (const d of DOCS) {
      const file = (form.elements.namedItem(d.name) as HTMLInputElement | null)?.files?.[0];
      if (file) files[d.key as DocKey] = file;
    }
    // Checked before sending (the backend answers 413 for a file over its MAX_UPLOAD_MB); the form stays filled.
    const tooBig = firstOversize(DOCS.map((d) => [d.label, files[d.key as DocKey]] as const));
    if (tooBig) { notify.error(tooBig); return; }
    setBusy(true);
    try {
      await onSubmit({
        vehicleNo: text(fd, 'vehicle_no'), chesisNo: text(fd, 'chesis_no'), ownerName: text(fd, 'owner_name'), type,
        brand: text(fd, 'brand'), mobile: text(fd, 'mobile'), capacity: text(fd, 'capacity'),
        registerDate: text(fd, 'register_date'), availableStatus: Number(fd.get('available_status')) as AvailableStatus,
        rcEx: text(fd, 'rc_ex'), licenseEx: text(fd, 'license_ex'), insuranceEx: text(fd, 'insurance_ex'), pucEx: text(fd, 'puc_ex'),
      }, files);
    } finally { setBusy(false); }
  };

  return (
    <Card>
      <form className="vehicle-form" aria-label="Vehicle" onSubmit={(e) => void submit(e)} onReset={() => { setType(vehicle?.type ?? ''); setFileErrors({}); }}>
        <div className="form-section">
          <div className="form-grid">
            <Input name="vehicle_no" placeholder="Vehicle Number" aria-label="Vehicle Number" required defaultValue={vehicle?.vehicleNo} />
            <Select name="type_of_vehical" aria-label="Select Vehical" required value={type} onChange={(e) => setType(e.target.value)}>
              {!update && <option value="">Select Vehical</option>}
              {typeNames.map((n) => <option key={n} value={n}>{n}</option>)}
            </Select>
            <Input name="chesis_no" placeholder="Chesis No" aria-label="Chesis No" required defaultValue={vehicle?.chesisNo} />
            <Input name="brand" placeholder="Vehicle Brand" aria-label="Vehicle Brand" required defaultValue={vehicle?.brand} />
            <Input name="owner_name" placeholder="Owners Name" aria-label="Owners Name" required defaultValue={vehicle?.ownerName} />
            <Input name="mobile" placeholder="Mobile Number" aria-label="Mobile Number" required maxLength={10} pattern="[0-9]{10}" defaultValue={vehicle?.mobile} />
            <Input name="register_date" type="date" placeholder="Registration date" aria-label="Registration date" required defaultValue={vehicle?.registerDate} />
            <Input name="capacity" placeholder="Capacity" aria-label="Capacity" required defaultValue={vehicle?.capacity} />
          </div>
        </div>
        <div className="form-section">
          <div className="form-grid vehicle-docs">
            {DOCS.map((d) => (
              <div key={d.key} className="vehicle-doc span-6">
                <div className="field">
                  <label htmlFor={`vehicle-${d.name}`}>{d.label}</label>
                  <Input
                    id={`vehicle-${d.name}`} name={d.name} type="file" accept=".pdf,.jpg,.jpeg,.png" required={!update}
                    aria-invalid={fileErrors[d.name] ? true : undefined} aria-describedby={fileErrors[d.name] ? `vehicle-${d.name}-error` : undefined}
                    onChange={(e) => {
                      const msg = oversizeMessage(d.label, e.target.files?.[0]);
                      setFileErrors((m) => { const { [d.name]: _old, ...rest } = m; void _old; return msg ? { ...rest, [d.name]: msg } : rest; });
                    }}
                  />
                  {fileErrors[d.name] && <div id={`vehicle-${d.name}-error`} className="field__error" role="alert">{fileErrors[d.name]}</div>}
                </div>
                <Input name={d.exName} type="date" aria-label={d.exLabel} required={!update || d.key === 'insurance'} defaultValue={vehicle?.[d.exKey]} />
              </div>
            ))}
          </div>
        </div>
        <div className="form-section">
          <div className="form-grid">
            <Select name="available_status" aria-label="Status Of availability" required defaultValue={vehicle ? String(vehicle.availableStatus) : ''}>
              {!update && <option value="" disabled>Status Of availability</option>}
              <option value="1">Available</option>
              <option value="2">Not Available</option>
            </Select>
          </div>
        </div>
        <div className="form-actions">
          <button type="submit" className="btn btn--primary" disabled={busy}>Save</button>
          {update
            ? <Link to="/vehicles" className="btn">Back</Link>
            : <button type="reset" className="btn btn--danger">Clear</button>}
        </div>
      </form>
    </Card>
  );
}
