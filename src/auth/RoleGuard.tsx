import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from './useAuth';

/** Pages a manager may open: parcels, returned parcels, the Day Book report and the shared city, customer and material lists. The server refuses everything else too. */
const MANAGER_PAGES: RegExp[] = [
  /^\/parcels$/,
  /^\/parcels\/new$/,
  /^\/parcels\/\d+\/(edit|print)$/,
  /^\/reports\/daybook(\/view|\/print)?$/,
  /^\/(cities|members|materials)$/,
  /^\/members\/\d+\/edit$/,
  /^\/returns$/,
];

export const managerMayOpen = (pathname: string) => MANAGER_PAGES.some((re) => re.test(pathname.replace(/(?<=.)\/$/, '')));

/** Sends a manager who opens any other page (including the dashboard) to the parcel list. Admins pass through. */
export function RoleGuard() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  if (user?.role === 'manager' && !managerMayOpen(pathname)) return <Navigate to="/parcels" replace />;
  return <Outlet />;
}
