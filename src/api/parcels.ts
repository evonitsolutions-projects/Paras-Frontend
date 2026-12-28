import type { Parcel, ParcelInput, ParcelPage, ParcelQuery, ParcelStatus, PaymentStatus } from '../types/parcel';
import { apiDelete, apiGet, apiPost, apiPut, type Paged } from './http';
import { num, str, type Raw } from './crud';

/** Backend parcel JSON -> Parcel (numbers stay numbers; anything not 1 is Paid / not on a trip, as the reports treat it). */
export const toParcel = (raw: unknown): Parcel => {
  const r = raw as Raw;
  return {
    id: num(r.id),
    date: str(r.date).slice(0, 10),
    consignorName: str(r.consignorName),
    consignorPhone: str(r.consignorPhone),
    consignorPhone1: str(r.consignorPhone1),
    consignorAddress: str(r.consignorAddress),
    fromCity: str(r.fromCity),
    consigneeName: str(r.consigneeName),
    consigneePhone: str(r.consigneePhone),
    consigneePhone1: str(r.consigneePhone1),
    toCity: str(r.toCity),
    invoice: str(r.invoice),
    material: str(r.material),
    noOfPackage: str(r.noOfPackage),
    description: str(r.description),
    weight: str(r.weight),
    freight: num(r.freight),
    hamali: num(r.hamali),
    crossAmount: num(r.crossAmount),
    otherCharges: num(r.otherCharges),
    total: num(r.total),
    amtPaid: num(r.amtPaid),
    amtPending: num(r.amtPending),
    statusOfAmount: (num(r.statusOfAmount) === 1 ? 1 : 2) as PaymentStatus,
    parcelStatus: (num(r.parcelStatus) === 2 ? 2 : 1) as ParcelStatus,
    ...(typeof r.mine === 'boolean' ? { mine: r.mine, addedBy: str(r.addedBy) } : {}),
  };
};

/** Drops empty values so the backend sees only the filters in use. */
const params = (q: ParcelQuery): Record<string, string | number> => {
  const out: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(q)) {
    if (v === undefined || v === null) continue;
    if (typeof v === 'string' && v.trim() === '') continue;
    out[k] = typeof v === 'string' ? v.trim() : v;
  }
  return out;
};

/**
 * Parcels (table `parcel`, LR number = id): /api/parcels. The list is paged on the server (89k rows):
 * never load everything. Total, pending and isPaid are computed by the backend (the source of truth).
 */
export const parcelsApi = {
  /** GET /parcels?from&to&search&page&limit&sort&dir -> one page plus the total match count. */
  query: async (q: ParcelQuery = {}): Promise<ParcelPage> => {
    const page = await apiGet<Paged<unknown>>('/parcels', params(q));
    return { rows: page.rows.map(toParcel), total: num(page.total) };
  },
  get: async (id: number): Promise<Parcel> => toParcel(await apiGet<unknown>(`/parcels/${id}`)),
  create: async (input: ParcelInput): Promise<Parcel> => toParcel(await apiPost<unknown>('/parcels', input)),
  update: async (id: number, input: ParcelInput): Promise<Parcel> => toParcel(await apiPut<unknown>(`/parcels/${id}`, input)),
  /** The backend cascades (group sms rows, sent_sms, add_tripsheet) in one transaction. */
  remove: (id: number): Promise<void> => apiDelete(`/parcels/${id}`),
  /** GET /tripsheets/unassigned: parcels not on a trip (parcel_status 1), newest first (assign list + its print). */
  unassigned: async (): Promise<Parcel[]> => (await apiGet<unknown[]>('/tripsheets/unassigned')).map(toParcel),
};
