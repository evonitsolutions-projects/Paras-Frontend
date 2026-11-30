import { useCallback, useEffect, useId, useState, type FormEvent } from 'react';
import { PageHeader } from '../../../components/PageHeader';
import { citiesApi } from '../../../api/cities';
import { reportsApi } from '../../../api/reports';
import { errorMessage } from '../../../api/http';
import { Select } from '../../../components/FormField';
import { todayYmd } from '../../../utils/dates';
import { notify } from '../../../utils/notify';
import { RangeFields } from '../components/RangeFields';
import { TripTable, type ReportLine } from '../components/TripTable';
import { LoadError } from '../components/LoadError';
import '../components/reports.css';

interface Totals { cross: number; act: number; paid: number; toPay: number }
interface Result { lines: ReportLine[]; places: string[]; from: string; to: string; totals: Totals | null }

/**
 * individual_destination1 ("Destination Report": tripsheet rows by assigned date) and
 * new_destination1 (`variant="new"`: every parcel by parcel date, with Act-Amt and a totals footer).
 */
export function DestinationReportPage({ variant = 'tripsheet' }: { variant?: 'tripsheet' | 'new' }) {
  const isNew = variant === 'new';
  const today = todayYmd();
  const selectId = useId();
  const [cities, setCities] = useState<string[]>([]);
  const [citiesError, setCitiesError] = useState<string | null>(null);
  const [range, setRange] = useState({ from: today, to: today });
  const [places, setPlaces] = useState<string[]>([]);
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);

  const loadCities = useCallback(() => {
    setCitiesError(null);
    citiesApi.list().then((c) => setCities([...new Set(c.map((x) => x.name))]), (e: unknown) => setCitiesError(errorMessage(e, 'Could not load places')));
  }, []);
  useEffect(loadCities, [loadCities]);

  const view = async (e: FormEvent) => {
    e.preventDefault();
    if (busy || places.length === 0) return;
    setBusy(true);
    try {
      if (isNew) {
        const r = await reportsApi.newDestination(places, range.from, range.to);
        setResult({ lines: r.rows, places, ...range, totals: r.totals });
      } else {
        const r = await reportsApi.destination(places, range.from, range.to);
        setResult({ lines: r.lines, places, ...range, totals: null });
      }
    } catch (err) {
      notify.error(errorMessage(err, 'Could not load the report'));
    } finally {
      setBusy(false);
    }
  };

  const totals = result?.totals ?? null;
  const cols = isNew ? 11 : 10;
  const top = result && (
    <>
      <tr className="report-title-row"><th colSpan={cols}>Tripsheet Report</th></tr>
      <tr className="report-meta"><th colSpan={Math.ceil(cols / 2)}>From: {result.from}</th><th colSpan={Math.floor(cols / 2)}>To: {result.to}</th></tr>
      <tr className="report-meta"><th colSpan={2}>Destination</th><th colSpan={cols - 2}>{result.places.map((p) => `-${p}`).join('')}</th></tr>
    </>
  );

  return (
    <>
      <PageHeader title={isNew ? 'New Destination Report' : 'Destination Report'} />
      {citiesError && <LoadError title="Could not load places" message={citiesError} onRetry={loadCities} />}
      <form className="filter-panel filter-bar report-bar no-print" onSubmit={(e) => void view(e)}>
        <RangeFields from={range.from} to={range.to} onChange={setRange} />
        <div className="field report-bar__places">
          <Select
            id={selectId} aria-label="Destination" fieldLabel="Destination" multiple required value={places}
            onChange={(e) => setPlaces([...e.target.selectedOptions].map((o) => o.value))}
          >
            {cities.map((c) => <option key={c} value={c}>{c}</option>)}
          </Select>
        </div>
        <div className="filter-bar__actions">
          <button type="submit" className="btn btn--primary" disabled={busy}>View Report</button>
          <button type="button" className="btn" onClick={() => window.print()}>PDF</button>
        </div>
      </form>
      {result && (
        <div className="card">
        <TripTable
          lines={result.lines} withAct={isNew} top={top}
          tfoot={totals && (
            <tfoot>
              <tr>
                <td colSpan={6} />
                <td className="report-num">{totals.cross}</td><td className="report-num">{totals.act}</td>
                <td className="report-num">{totals.paid}</td><td className="report-num">{totals.toPay}</td><td />
              </tr>
            </tfoot>
          )}
        />
        </div>
      )}
    </>
  );
}
