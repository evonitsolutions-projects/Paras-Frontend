import { useCallback, useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../../../components/PageHeader';
import { Card } from '../../../components/Card';
import { FormField, Input, Select } from '../../../components/FormField';
import { AsyncSelect, type Option } from '../../../components/AsyncSelect';
import { parcelsApi } from '../../../api/parcels';
import { tripsheetsApi, type PersonOption } from '../../../api/tripsheets';
import { vehiclesApi } from '../../../api/vehicles';
import { errorMessage } from '../../../api/http';
import type { Parcel } from '../../../types/parcel';
import type { Vehicle } from '../../../types/vehicle';
import { todayYmd } from '../../../utils/dates';
import { notify } from '../../../utils/notify';
import { PlainTable, useSubmitting, type PlainColumn } from '../../masters/components';
import { parcelColumns } from '../components/parcelColumns';
import '../components/tripsheets.css';

const num = (s: FormDataEntryValue | null) => Number.parseFloat(String(s ?? '')) || 0;
const text = (fd: FormData, k: string) => String(fd.get(k) ?? '').trim();
/** Grouping key of a To Address: trimmed, upper case (the stored names vary in case and spacing). */
const cityKey = (p: Parcel) => p.toCity.trim().toUpperCase();

/** "90601, 90603,90610" -> unique trimmed entries (empty ones dropped). */
function splitLrNumbers(input: string): string[] {
  return [...new Set(input.split(',').map((s) => s.trim()).filter(Boolean))];
}

/** The employee position hamali workers are listed from (the server matches it as a prefix: HAMAL, HAMALI). */
const HAMALI_POSITION = 'hamal';
const toOptions = (people: PersonOption[], exclude?: Option | null): Option[] =>
  people.filter((x) => !exclude || x.name.trim().toLowerCase() !== String(exclude.label).trim().toLowerCase()).map((x) => ({ value: x.id, label: x.name }));

/** add_tripsheet: reached from the Day Book. One form wraps the trip fields and the unassigned-parcel table. */
export function TripsheetNewPage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [parcels, setParcels] = useState<Parcel[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formKey, setFormKey] = useState(0);
  // Ticks are kept here (not in the DOM). Picking To Address cities ticks their parcels, typing LR numbers ticks those
  // parcels as you type; un-picking / deleting takes back only what that pick added. Manual ticks work alongside.
  const [selected, setSelected] = useState<ReadonlySet<number>>(new Set());
  const [cities, setCities] = useState<string[]>([]);
  const [lrText, setLrText] = useState('');
  /** Parcels the LR box ticked itself (not already ticked); only those are taken back when the number is deleted. */
  const [lrOwned, setLrOwned] = useState<ReadonlySet<number>>(new Set());
  const { submitting, guard } = useSubmitting();
  // Driver and hamali workers are picked from the employee lists (type to search), never typed free.
  const [driver, setDriver] = useState<Option | null>(null);
  const [hamali1, setHamali1] = useState<Option | null>(null);
  const [hamali2, setHamali2] = useState<Option | null>(null);

  const loadParcels = useCallback(async () => {
    setLoading(true);
    setError(null);
    try { setParcels(await parcelsApi.unassigned()); } catch (e) { setError(errorMessage(e, 'Could not load parcels')); } finally { setLoading(false); }
  }, []);
  useEffect(() => {
    void loadParcels();
    vehiclesApi.available().then(setVehicles, (e: unknown) => notify.error(errorMessage(e, 'Could not load vehicles')));
  }, [loadParcels]);

  const cityList = useMemo(() => [...new Set(parcels.map(cityKey).filter(Boolean))].sort((x, y) => x.localeCompare(y)), [parcels]);
  /** Ticked parcels still in the list, in list order. */
  const selectedIds = useMemo(() => parcels.filter((p) => selected.has(p.id)).map((p) => p.id), [parcels, selected]);
  const known = useMemo(() => new Set(parcels.map((p) => p.id)), [parcels]);
  const lrEntries = useMemo(() => splitLrNumbers(lrText), [lrText]);
  const lrMissing = lrEntries.filter((e) => !/^\d+$/.test(e) || !known.has(Number(e)));

  const toggle = (id: number, on: boolean) => {
    if (!on) setLrOwned((o) => { const n = new Set(o); n.delete(id); return n; });
    setSelected((s) => {
      const next = new Set(s);
      if (on) next.add(id); else next.delete(id);
      return next;
    });
  };
  const onCities = (picked: string[]) => {
    const added = picked.filter((c) => !cities.includes(c));
    const removed = cities.filter((c) => !picked.includes(c));
    setCities(picked);
    setSelected((s) => {
      const next = new Set(s);
      for (const p of parcels) {
        const k = cityKey(p);
        if (added.includes(k)) next.add(p.id);
        else if (removed.includes(k)) next.delete(p.id);
      }
      return next;
    });
  };
  const onLrText = (value: string) => {
    const after = new Set(splitLrNumbers(value).filter((e) => /^\d+$/.test(e)).map(Number));
    const owned = new Set(lrOwned);
    const next = new Set(selected);
    for (const id of after) if (known.has(id) && !next.has(id)) { next.add(id); owned.add(id); }
    for (const id of [...owned]) if (!after.has(id)) { next.delete(id); owned.delete(id); }
    setLrText(value);
    setLrOwned(owned);
    setSelected(next);
  };
  const onLrKey = (e: KeyboardEvent<HTMLInputElement>) => {
    // Enter must not submit the assign form.
    if (e.key === 'Enter') e.preventDefault();
  };
  const clearPicks = () => { setSelected(new Set()); setCities([]); setLrText(''); setLrOwned(new Set()); };

  const submit = async (form: HTMLFormElement) => {
    const fd = new FormData(form);
    const parcelIds = selectedIds;
    if (parcelIds.length === 0) { notify.error('Please select at least one parcel'); return; }
    if (!driver) { notify.error('Please select the driver from the list'); return; }
    let assigned: number[];
    try {
      ({ assigned } = await tripsheetsApi.assign({
        vehicleId: Number(fd.get('vehicle_id')), parcelIds, assignedDate: text(fd, 'date'), driverName: String(driver.label),
        hamali1: hamali1 ? String(hamali1.label) : '', hamali2: hamali2 ? String(hamali2.label) : '', diesel: num(fd.get('diesel')), toll: num(fd.get('toll')), hamaliCharge: num(fd.get('hcharge')),
      }));
    } catch (err) {
      notify.error(errorMessage(err, 'Could not assign parcels'));
      return;
    }
    // The legacy page alerts once per parcel; one message for the whole batch is the intended behaviour.
    // Parcels another user put on a trip meanwhile are skipped by the backend.
    if (assigned.length === 0) notify.error('The selected parcels are already on a trip');
    else notify.success('Parcel Assigned To Trip..');
    setFormKey((k) => k + 1);
    setDriver(null);
    setHamali1(null);
    setHamali2(null);
    clearPicks();
    await loadParcels();
  };

  const columns: PlainColumn<Parcel>[] = [
    ...parcelColumns(),
    { header: 'Action', cell: (p) => (
        <input type="checkbox" value={p.id} aria-label={`Select ${p.id}`} checked={selected.has(p.id)} onChange={(e) => toggle(p.id, e.target.checked)} />
      ) },
  ];

  return (
    <>
      <PageHeader title="Assign Parcels To Vehicle" />
      <Card>
        <form key={formKey} className="trip-form" aria-label="Assign Parcels To Vehicle" onReset={clearPicks} onSubmit={(e) => { e.preventDefault(); const f = e.currentTarget; void guard(() => submit(f)); }}>
          <section className="form-section">
            <h2 className="form-section__title">Trip details</h2>
            <div className="form-grid">
              <FormField label="Vehicle" required>
                <Select name="vehicle_id" aria-label="Select Vehicle" defaultValue="">
                  <option value="">Select Vehicle</option>
                  {vehicles.map((v) => <option key={v.id} value={v.id}>{`${v.vehicleNo}:${v.type}`}</option>)}
                </Select>
              </FormField>
              <FormField label="Driver Name" required>
                <AsyncSelect
                  placeholder="Driver Name" aria-label="Driver Name" value={driver} onChange={setDriver} onClear={() => setDriver(null)}
                  loadOptions={(q) => tripsheetsApi.drivers(q).then((r) => toOptions(r))}
                />
              </FormField>
              <FormField label="Hamali Name 1">
                <AsyncSelect
                  placeholder="hamali Name1" aria-label="hamali Name1" value={hamali1} onChange={setHamali1} onClear={() => setHamali1(null)}
                  loadOptions={(q) => tripsheetsApi.employees(q, HAMALI_POSITION).then((r) => toOptions(r, hamali2))}
                />
              </FormField>
              <FormField label="Hamali Name 2">
                <AsyncSelect
                  placeholder="hamali Name2" aria-label="hamali Name2" value={hamali2} onChange={setHamali2} onClear={() => setHamali2(null)}
                  loadOptions={(q) => tripsheetsApi.employees(q, HAMALI_POSITION).then((r) => toOptions(r, hamali1))}
                />
              </FormField>
              <FormField label="Diesel Charges" required>
                <Input name="diesel" placeholder="Diesel Charges" aria-label="Diesel Charges" inputMode="decimal" />
              </FormField>
              <FormField label="Toll Charges">
                <Input name="toll" placeholder="Toll Charges" aria-label="Toll Charges" inputMode="decimal" />
              </FormField>
              <FormField label="Hamali Charges" required>
                <Input name="hcharge" placeholder="hamali Charges" aria-label="hamali Charges" inputMode="decimal" />
              </FormField>
              <FormField label="Trip date" required>
                <Input name="date" type="date" aria-label="Trip date" defaultValue={todayYmd()} />
              </FormField>
            </div>
          </section>
          <section className="form-section">
            <h2 className="form-section__title">Select parcels</h2>
            <p className="form-section__desc">Pick a To Address to tick all its parcels, or type LR numbers separated by commas.</p>
            <div className="trip-pick">
              <div className="trip-pick__col">
                <label className="trip-pick__label" htmlFor="trip-city">
                  Select To Address{cities.length > 0 && <span className="trip-pick__count">{cities.length} picked</span>}
                </label>
                <Select
                  id="trip-city" multiple size={6} aria-label="Select To Address" className="trip-pick__city" value={cities}
                  onChange={(e) => onCities([...e.target.selectedOptions].map((o) => o.value))}
                >
                  {cityList.map((c) => <option key={c} value={c}>{c}</option>)}
                </Select>
                <span className="trip-pick__hint">Hold Ctrl (Cmd on Mac) to pick more than one city.</span>
              </div>
              <div className="trip-pick__col">
                <label className="trip-pick__label" htmlFor="trip-lr">Enter LR No</label>
                <Input
                  id="trip-lr" aria-label="Enter LR No (comma separated)" placeholder="Enter LR No (comma separated)" className="trip-pick__lr"
                  value={lrText} onChange={(e) => onLrText(e.target.value)} onKeyDown={onLrKey} autoComplete="off"
                />
                <span className="trip-pick__hint">Example: 90601, 90603, 90610. The parcels are ticked as you type.</span>
                {lrMissing.length > 0 && <p role="status" aria-label="LR check result" className="trip-pick__result">{`Not in the unassigned list: ${lrMissing.join(', ')}`}</p>}
              </div>
              <div className="trip-pick__summary" aria-live="polite">
                {selectedIds.length > 0 ? (
                  <>
                    <strong>{selectedIds.length} {selectedIds.length === 1 ? 'parcel' : 'parcels'} selected</strong>
                    <span className="trip-pick__chips" aria-label={`Selected LR No (${selectedIds.length}): ${selectedIds.join(', ')}`}>
                      {selectedIds.slice(0, 40).map((id) => <span key={id} className="trip-pick__chip">{id}</span>)}
                      {selectedIds.length > 40 && <span className="trip-pick__chip trip-pick__chip--more">{`+${selectedIds.length - 40} more`}</span>}
                    </span>
                    <button type="button" className="btn btn--sm" onClick={clearPicks}>Clear selection</button>
                  </>
                ) : <span className="trip-pick__none">No parcel selected</span>}
              </div>
            </div>
            <div className="trip-actions-bar">
              <button type="submit" className="btn btn--primary" disabled={submitting}>Assign</button>
              <button type="reset" className="btn btn--danger">Cancel</button>
              <Link to="/tripsheets/print" target="_blank" rel="noopener" className="btn">Print</Link>
            </div>
          </section>
          <div className="trip-table">
            <div className="trip-table__head">
              <h2 className="form-section__title">Unassigned parcels</h2>
              <span className="trip-table__count">{parcels.length} total</span>
            </div>
            <div className="trip-scroll">
              <PlainTable columns={columns} rows={parcels} rowKey={(p) => p.id} loading={loading} error={error} onRetry={() => void loadParcels()} emptyMessage="No unassigned parcels" rowClassName={(p) => (selected.has(p.id) ? 'is-picked' : undefined)} />
            </div>
          </div>
        </form>
      </Card>
    </>
  );
}
