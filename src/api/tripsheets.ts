import type { AssignInput, AssignResult, Tripsheet, TripWithParcel, VehicleTrips, VehicleTripTotal } from '../types/tripsheet';
import { apiGet, apiPost, http } from './http';
import { num, str, type Raw } from './crud';
import { toParcel } from './parcels';

export const toTripsheet = (raw: unknown): Tripsheet => {
  const r = raw as Raw;
  return {
    id: num(r.id), vehicleId: num(r.vehicleId), parcelId: num(r.parcelId), assignedDate: str(r.assignedDate).slice(0, 10),
    driverName: str(r.driverName), hamali1: str(r.hamali1), hamali2: str(r.hamali2),
    diesel: num(r.diesel), toll: num(r.toll), hamaliCharge: num(r.hamaliCharge),
  };
};

const toTripWithParcel = (raw: unknown): TripWithParcel => ({ ...toTripsheet(raw), parcel: toParcel((raw as Raw).parcel) });

const toVehicleTotal = (raw: unknown): VehicleTripTotal => {
  const r = raw as Raw;
  return {
    vehicleId: num(r.vehicleId), vehicleNo: str(r.vehicleNo), type: str(r.type), ownerMobile: str(r.ownerMobile),
    totalPackages: num(r.totalPackages), totalAmount: num(r.totalAmount),
  };
};

const ids = (v: unknown): number[] => (Array.isArray(v) ? v.map(num) : []);

/** One person in the driver / hamali pickers. */
export interface PersonOption { id: number; name: string }
const toPeople = (raw: unknown): PersonOption[] => (Array.isArray(raw) ? raw.map((x) => ({ id: num((x as Raw).id), name: str((x as Raw).name) })) : []);

/** Tripsheets (table add_tripsheet, one row per parcel on a vehicle): /api/tripsheets. */
export const tripsheetsApi = {
  /** GET /tripsheets/drivers[?q=]: employees whose position is Driver (or that have a driver login); q = typed name fragment. */
  drivers: async (q = ''): Promise<PersonOption[]> => toPeople(await apiGet<unknown[]>('/tripsheets/drivers', q ? { q } : undefined)),
  /** GET /tripsheets/employees[?q=&position=]: employees; position "hamal" keeps the hamali workers. */
  employees: async (q = '', position = ''): Promise<PersonOption[]> => {
    const params = { ...(q ? { q } : {}), ...(position ? { position } : {}) };
    return toPeople(await apiGet<unknown[]>('/tripsheets/employees', Object.keys(params).length ? params : undefined));
  },
  /**
   * add_tripsheet: one row per parcel (the trip fields repeat). Parcels already on a trip (or unknown) are skipped;
   * assigned parcels get parcel_status 2. All in one transaction on the backend.
   */
  assign: async (input: AssignInput): Promise<AssignResult> => {
    const r = await apiPost<Raw>('/tripsheets', input);
    return { assigned: ids(r.assigned), skipped: ids(r.skipped) };
  },

  /** view_vehicle_all_parcel: a vehicle's rows (with their parcels) assigned inside the inclusive range. */
  byVehicle: async (vehicleId: number, from: string, to: string): Promise<VehicleTrips> => {
    const r = await apiGet<Raw>(`/tripsheets/vehicle/${vehicleId}`, { from, to });
    return { vehicleId: num(r.vehicleId), from: str(r.from), to: str(r.to), rows: (Array.isArray(r.rows) ? r.rows : []).map(toTripWithParcel) };
  },

  /** view_tripsheet: one row per vehicle that has any tripsheet row, with all-time package and amount totals. */
  vehicleTotals: async (): Promise<VehicleTripTotal[]> => (await apiGet<unknown[]>('/tripsheets/vehicles')).map(toVehicleTotal),

  /** Cancel: deletes the row and puts the parcel back to unassigned (parcel_status 1). Returns the parcel id. */
  cancel: async (tripsheetId: number): Promise<{ parcelId: number }> => {
    const res = await http.delete<Raw>(`/tripsheets/${tripsheetId}`);
    return { parcelId: num(res.data?.parcelId) };
  },
};
