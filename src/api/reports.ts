import type { Parcel } from '../types/parcel';
import type {
  CrossReport, DayBookDetail, DayBookSummary, DestinationReport, IndividualReport, NewDestinationReport, NewDestinationRow,
  TripDetail, TripLine, VehicleTripSummary,
} from '../types/report';
import { apiGet, http } from './http';
import { num, str, type Raw } from './crud';
import { toParcel } from './parcels';
import { toTripsheet } from './tripsheets';

const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const parcels = (v: unknown): Parcel[] => list(v).map(toParcel);
const obj = (v: unknown): Raw => (v && typeof v === 'object' ? (v as Raw) : {});
const status = (v: unknown): 'To Pay' | 'Paid' => (v === 'To Pay' ? 'To Pay' : 'Paid');

export const toTripLine = (raw: unknown): TripLine => {
  const r = obj(raw);
  return { trip: toTripsheet(r.trip), parcel: toParcel(r.parcel), paid: num(r.paid), toPay: num(r.toPay), status: status(r.status) };
};

const toNewDestinationRow = (raw: unknown): NewDestinationRow => {
  const r = obj(raw);
  return { parcel: toParcel(r.parcel), actAmt: num(r.actAmt), paid: num(r.paid), toPay: num(r.toPay), status: status(r.status) };
};

/** Repeated `places=A&places=B` (the backend keeps the order: grouping order of the report). */
const placesParams = (places: string[], from: string, to: string) => {
  const p = new URLSearchParams({ from, to });
  for (const place of places) p.append('places', place);
  return p;
};

/** Saves a Blob under `filename` (browser download). */
export function saveBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

/** Read-only report endpoints (/api/reports): all aggregation happens on the backend. `from`/`to` are YYYY-MM-DD, inclusive. */
export const reportsApi = {
  dayBook: async (from: string, to: string): Promise<DayBookSummary> => {
    const r = await apiGet<Raw>('/reports/daybook', { from, to });
    return { from: str(r.from), to: str(r.to), totalParcels: num(r.totalParcels), totalPackages: num(r.totalPackages), totalAmount: num(r.totalAmount) };
  },

  dayBookParcels: async (from: string, to: string): Promise<DayBookDetail> => {
    const r = await apiGet<Raw>('/reports/daybook/parcels', { from, to });
    const t = obj(r.totals);
    return { from: str(r.from), to: str(r.to), totals: { count: num(t.count), packages: num(t.packages), amount: num(t.amount) }, rows: parcels(r.rows) };
  },

  tripsheets: async (from: string, to: string): Promise<VehicleTripSummary[]> => {
    const r = await apiGet<Raw>('/reports/tripsheets', { from, to });
    return list(r.rows).map((x) => {
      const v = obj(x);
      return { vehicleId: num(v.vehicleId), vehicleNo: str(v.vehicleNo), totalParcels: num(v.totalParcels), totalAmount: num(v.totalAmount), date: str(v.date).slice(0, 10) };
    });
  },

  /** 404 ApiError for an unknown vehicle. */
  tripDetail: async (vehicleId: number, from: string, to: string): Promise<TripDetail> => {
    const r = await apiGet<Raw>(`/reports/tripsheets/${vehicleId}`, { from, to });
    const h = obj(r.header);
    return {
      from: str(r.from), to: str(r.to),
      header: {
        vehicleNo: str(h.vehicleNo), owner: str(h.owner), driver: str(h.driver), hamali1: str(h.hamali1), hamali2: str(h.hamali2),
        diesel: num(h.diesel), toll: num(h.toll), hamaliCharge: num(h.hamaliCharge),
      },
      lines: list(r.lines).map(toTripLine),
      crossTotal: num(r.crossTotal), toPayTotal: num(r.toPayTotal), paidTotal: num(r.paidTotal), total: num(r.total),
      hamaliDiesel: num(r.hamaliDiesel), crossToll: num(r.crossToll), mainTotal: num(r.mainTotal),
    };
  },

  individual: async (name: string, from: string, to: string): Promise<IndividualReport> => {
    const r = await apiGet<Raw>('/reports/individual', { name: name.trim(), from, to });
    const t = obj(r.totals);
    return {
      name: str(r.name), from: str(r.from), to: str(r.to), rows: parcels(r.rows),
      totals: { parcels: num(t.parcels), packages: num(t.packages), amount: num(t.amount), paid: num(t.paid), toPay: num(t.toPay) },
    };
  },

  destination: async (places: string[], from: string, to: string): Promise<DestinationReport> => {
    const r = await apiGet<Raw>('/reports/destination', placesParams(places, from, to));
    return { from: str(r.from), to: str(r.to), places: list(r.places).map(str), lines: list(r.lines).map(toTripLine) };
  },

  newDestination: async (places: string[], from: string, to: string): Promise<NewDestinationReport> => {
    const r = await apiGet<Raw>('/reports/new-destination', placesParams(places, from, to));
    const t = obj(r.totals);
    return {
      from: str(r.from), to: str(r.to), places: list(r.places).map(str), rows: list(r.rows).map(toNewDestinationRow),
      totals: { cross: num(t.cross), act: num(t.act), paid: num(t.paid), toPay: num(t.toPay) },
    };
  },

  cross: async (name: string, from: string, to: string): Promise<CrossReport> => {
    const r = await apiGet<Raw>('/reports/cross', { name: name.trim(), from, to });
    return { name: str(r.name), from: str(r.from), to: str(r.to), rows: parcels(r.rows), total: num(r.total) };
  },

  /** GET /reports/cross/export: the backend's "cross report.xls" (HTML table, opened by Excel), downloaded with the session cookie. */
  crossExport: async (name: string, from: string, to: string): Promise<void> => {
    const res = await http.get<Blob>('/reports/cross/export', { params: { name: name.trim(), from, to }, responseType: 'blob' });
    const match = /filename="?([^";]+)"?/i.exec(String(res.headers['content-disposition'] ?? ''));
    saveBlob(res.data, match?.[1] ?? 'cross report.xls');
  },
};
