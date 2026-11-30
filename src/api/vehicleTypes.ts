import type { VehicleType } from '../types/vehicle';
import { apiGet, apiPost } from './http';
import { num, str, type Raw } from './crud';

const toVehicleType = (raw: unknown): VehicleType => {
  const r = raw as Raw;
  return { id: num(r.id), name: str(r.name) };
};

/** The legacy `vehicles` table behind the vehicle-type dropdown: GET/POST /api/vehicles/types (409 on a repeat). */
export const vehicleTypesApi = {
  list: async (): Promise<VehicleType[]> => (await apiGet<unknown[]>('/vehicles/types')).map(toVehicleType),
  create: async (input: Omit<VehicleType, 'id'>): Promise<VehicleType> =>
    toVehicleType(await apiPost<unknown>('/vehicles/types', { name: input.name.trim() })),
};
