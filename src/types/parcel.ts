/** parcel.parcel_status: 1 = not on a trip, 2 = on a trip. */
export type ParcelStatus = 1 | 2;
/** parcel.status_of_amount: 1 = To Pay, 2 = Paid. */
export type PaymentStatus = 1 | 2;

/** One row of the legacy `parcel` table (money kept as numbers). The LR number is the id. */
export interface Parcel {
  id: number;
  /** ISO date, YYYY-MM-DD (parcel_date). */
  date: string;
  consignorName: string;
  consignorPhone: string;
  consignorPhone1: string;
  consignorAddress: string;
  /** from_place_name */
  fromCity: string;
  consigneeName: string;
  consigneePhone: string;
  consigneePhone1: string;
  /** to_place_name (the legacy form saves its one destination select into to_place_name and to_address). */
  toCity: string;
  invoice: string;
  /** Three comma-joined slots, e.g. "Steel Pipes,Rice Bags," (legacy `material`). */
  material: string;
  /** Three comma-joined slots, e.g. "3,4," (legacy `no_of_package`). */
  noOfPackage: string;
  description: string;
  weight: string;
  freight: number;
  hamali: number;
  crossAmount: number;
  otherCharges: number;
  /** freight + hamali + cross_amount + other_charges + 10 (recalculated by the api). */
  total: number;
  amtPaid: number;
  /** total - amt_paid (may be negative: overpaid). */
  amtPending: number;
  statusOfAmount: PaymentStatus;
  parcelStatus: ParcelStatus;
  /** Manager list only: the manager who entered it, and whether it is theirs (only theirs can be changed). */
  addedBy?: string;
  mine?: boolean;
}

/** What the form submits. Total, pending and parcel status are owned by the api. */
export type ParcelInput = Omit<Parcel, 'id' | 'total' | 'amtPending' | 'parcelStatus' | 'addedBy' | 'mine'>;

/** Sort keys the backend accepts for GET /parcels (PARCEL_SORT_KEYS); DataTable column ids must match them. */
export type ParcelSortKey =
  | 'id' | 'date' | 'material' | 'noOfPackage' | 'weight' | 'consignorName' | 'consigneeName'
  | 'consignorAddress' | 'toCity' | 'total' | 'statusOfAmount';

/**
 * Day Book query (GET /parcels): the date range is ignored whenever `search` is non-empty (as in parcel_server.php).
 * Paged on the server: page is 1-based, limit max 100 (default 25), default sort id desc.
 */
export interface ParcelQuery {
  from?: string;
  to?: string;
  search?: string;
  /** Managers: 'all' also lists the other managers' parcels (default: only their own). */
  scope?: 'mine' | 'all';
  page?: number;
  limit?: number;
  sort?: string;
  dir?: 'asc' | 'desc';
}

export interface ParcelPage { rows: Parcel[]; total: number }
