import type { Option } from '../components/AsyncSelect';
import { apiGet } from './http';
import { num, str, type Raw } from './crud';

/** GET /lookup/<kind>?q= -> up to 20 `{ value, label }` options (trimmed q, max 100 chars, matched with LIKE %q%). */
const lookup = (kind: string) => async (q: string): Promise<Option[]> => {
  const rows = await apiGet<unknown[]>(`/lookup/${kind}`, { q: q.trim().slice(0, 100) });
  return rows.map((r) => ({ value: num((r as Raw).value), label: str((r as Raw).label) }));
};

/** Customers by name or phone (label = customer name). */
export const searchCustomers = lookup('customers');
export const searchMaterials = lookup('materials');
/** Active places from the `city` table. */
export const searchCities = lookup('cities');
/** Rows of the legacy `vehicles` (vehicle type) table. */
export const searchVehicleTypes = lookup('vehicle-types');
