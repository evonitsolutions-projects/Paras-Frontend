import { apiGet } from './http';

/** The four numeric tiles of home.php. */
export interface DashboardCounts { parcels: number; staff: number; vehicles: number; customers: number }

export const dashboardApi = {
  /** GET /dashboard -> { parcels, staff, vehicles, customers } (COUNT(*) on the backend). */
  counts: () => apiGet<DashboardCounts>('/dashboard'),
};
