import type { City, CityInput } from '../types/masters';
import { apiDelete, apiGet, apiPost, apiPut } from './http';
import { num, stampOf, str, type Raw } from './crud';

export type { City, CityInput };

const toCity = (raw: unknown): City => ({ id: num((raw as Raw).id), name: str((raw as Raw).name), ...stampOf(raw as Raw) });

/**
 * The legacy `city` table behind the parcel form's place dropdowns: /api/cities.
 * A duplicate name (case-insensitive) is rejected by the backend with 409 "Place Already Exist".
 */
export const citiesApi = {
  list: async (): Promise<City[]> => (await apiGet<unknown[]>('/cities')).map(toCity),
  create: async (input: CityInput): Promise<City> => toCity(await apiPost('/cities', input)),
  update: async (id: number, input: CityInput): Promise<City> => toCity(await apiPut(`/cities/${id}`, input)),
  remove: (id: number): Promise<void> => apiDelete(`/cities/${id}`),
};
