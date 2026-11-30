import type { Parcel } from './parcel';
import type { Tripsheet } from './tripsheet';

/** Report lines: status 1 is To Pay, anything else is Paid (amounts computed by the backend). */
export interface LineAmounts { paid: number; toPay: number; status: 'To Pay' | 'Paid' }

/** One add_tripsheet row with its parcel and the paid / to-pay split. */
export interface TripLine extends LineAmounts { trip: Tripsheet; parcel: Parcel }

/** GET /reports/daybook (day_book_report). */
export interface DayBookSummary { from: string; to: string; totalParcels: number; totalPackages: number; totalAmount: number }

/** GET /reports/daybook/parcels (view_all_parcel_report): every parcel of the range, in id order. */
export interface DayBookDetail { from: string; to: string; totals: { count: number; packages: number; amount: number }; rows: Parcel[] }

/** One row of GET /reports/tripsheets (tripsheet_report); `date` is the latest assigned date in range. */
export interface VehicleTripSummary { vehicleId: number; vehicleNo: string; totalParcels: number; totalAmount: number; date: string }

export interface TripHeader { vehicleNo: string; owner: string; driver: string; hamali1: string; hamali2: string; diesel: number; toll: number; hamaliCharge: number }

/** GET /reports/tripsheets/:vehicleId (view_all_tripsheet_report1 / print1). Header fields come from the last row. */
export interface TripDetail {
  from: string;
  to: string;
  header: TripHeader;
  lines: TripLine[];
  crossTotal: number;
  toPayTotal: number;
  paidTotal: number;
  total: number;
  hamaliDiesel: number;
  crossToll: number;
  mainTotal: number;
}

export interface IndividualTotals { parcels: number; packages: number; amount: number; paid: number; toPay: number }

/** GET /reports/individual: one consignor (exact name) in a parcel-date range. */
export interface IndividualReport { name: string; from: string; to: string; rows: Parcel[]; totals: IndividualTotals }

/** GET /reports/destination (individual_destination1): tripsheet rows by assigned date, grouped per place. */
export interface DestinationReport { from: string; to: string; places: string[]; lines: TripLine[] }

export interface NewDestinationRow extends LineAmounts { parcel: Parcel; actAmt: number }

/** GET /reports/new-destination (new_destination1): parcels by parcel date, grouped per place. */
export interface NewDestinationReport {
  from: string;
  to: string;
  places: string[];
  rows: NewDestinationRow[];
  totals: { cross: number; act: number; paid: number; toPay: number };
}

/** GET /reports/cross: one consignor's cross amounts in a parcel-date range. */
export interface CrossReport { name: string; from: string; to: string; rows: Parcel[]; total: number }
