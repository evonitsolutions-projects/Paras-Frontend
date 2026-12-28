import { apiGet, type Paged } from './http';
import { num, str, type Raw } from './crud';

export type ReturnReason = 'consignee_not_found' | 'consignee_refused' | 'wrong_address' | 'payment_issue' | 'damaged' | 'other';

export const RETURN_REASON_LABEL: Record<ReturnReason, string> = {
  consignee_not_found: 'Consignee not found',
  consignee_refused: 'Consignee refused',
  wrong_address: 'Address is wrong',
  payment_issue: 'Payment not available',
  damaged: 'Parcel damaged',
  other: 'Other',
};

export interface ReturnedParcel {
  id: number;
  parcelId: number;
  reason: ReturnReason;
  note: string;
  driverId: number;
  driverName: string;
  vehicleNo: string;
  assignedDate: string;
  returnedAt: string;
  /** Money the driver had already collected on the parcel. */
  collected: number;
  consignorName: string;
  consigneeName: string;
  toCity: string;
  total: number;
  /** Still waiting for a vehicle (not yet sent out again). */
  unassigned: boolean;
}

export interface ReturnsQuery { driverId?: number; reason?: ReturnReason | ''; from?: string; to?: string; page: number; limit: number }

const REASONS = Object.keys(RETURN_REASON_LABEL) as ReturnReason[];

const toReturned = (raw: unknown): ReturnedParcel => {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Raw;
  return {
    id: num(r.id), parcelId: num(r.parcelId), reason: REASONS.find((x) => x === r.reason) ?? 'other', note: str(r.note),
    driverId: num(r.driverId), driverName: str(r.driverName), vehicleNo: str(r.vehicleNo), assignedDate: str(r.assignedDate),
    returnedAt: str(r.returnedAt), collected: num(r.collected), consignorName: str(r.consignorName), consigneeName: str(r.consigneeName),
    toCity: str(r.toCity), total: num(r.total), unassigned: r.unassigned === true,
  };
};

/** Parcels drivers brought back: GET /returns (paged, newest first) and GET /returns/drivers (for the filter). */
export const returnsApi = {
  list: async (q: ReturnsQuery): Promise<{ rows: ReturnedParcel[]; total: number }> => {
    const params: Record<string, string | number> = { page: q.page, limit: q.limit };
    if (q.driverId) params.driverId = q.driverId;
    if (q.reason) params.reason = q.reason;
    if (q.from) params.from = q.from;
    if (q.to) params.to = q.to;
    const page = await apiGet<Paged<unknown>>('/returns', params);
    return { rows: page.rows.map(toReturned), total: num(page.total) };
  },
  drivers: async (): Promise<{ id: number; name: string }[]> =>
    (await apiGet<Raw[]>('/returns/drivers')).map((d) => ({ id: num(d.id), name: str(d.name) })),
};
