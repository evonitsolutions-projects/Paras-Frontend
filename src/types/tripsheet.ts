import type { Parcel } from './parcel';

/** One row of the legacy `add_tripsheet` table: a single parcel on a vehicle (the trip fields repeat on every row). */
export interface Tripsheet {
  id: number;
  /** fk_vehicle_id */
  vehicleId: number;
  /** fk_parcel_id (the LR number). */
  parcelId: number;
  /** ISO date, YYYY-MM-DD. */
  assignedDate: string;
  driverName: string;
  /** hamali1 / hamali2: the two hamali names. */
  hamali1: string;
  hamali2: string;
  diesel: number;
  toll: number;
  hamaliCharge: number;
}

/** What the Assign form submits. */
export interface AssignInput {
  vehicleId: number;
  parcelIds: number[];
  assignedDate: string;
  driverName: string;
  hamali1: string;
  hamali2: string;
  diesel: number;
  toll: number;
  hamaliCharge: number;
}

/** One row of view_tripsheet: a vehicle with everything ever assigned to it. */
export interface VehicleTripTotal {
  vehicleId: number;
  vehicleNo: string;
  type: string;
  ownerMobile: string;
  totalPackages: number;
  totalAmount: number;
}

/** POST /tripsheets result: parcel ids that got a row, and ids skipped (already on a trip or unknown). */
export interface AssignResult { assigned: number[]; skipped: number[] }

/** One add_tripsheet row joined with its parcel. */
export interface TripWithParcel extends Tripsheet { parcel: Parcel }

/** GET /tripsheets/vehicle/:id: one vehicle's rows with assigned_date in the (inclusive) range. */
export interface VehicleTrips { vehicleId: number; from: string; to: string; rows: TripWithParcel[] }
