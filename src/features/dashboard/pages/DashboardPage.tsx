import { useCallback, useEffect, useState } from 'react';
import { CalendarClock, Contact, Package, Truck, Users } from 'lucide-react';
import { PageHeader } from '../../../components/PageHeader';
import { Spinner } from '../../../components/Spinner';
import { dashboardApi, type DashboardCounts } from '../../../api/dashboard';
import { StatCard } from '../components/StatCard';
import '../components/dashboard.css';

export function DashboardPage() {
  const [counts, setCounts] = useState<DashboardCounts | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    setFailed(false);
    setCounts(null);
    dashboardApi.counts().then(setCounts, () => setFailed(true));
  }, []);

  useEffect(load, [load]);

  let body;
  if (failed) {
    body = (
      <div className="dashboard__state" role="alert">
        <p>Could not load the dashboard. Please try again.</p>
        <button type="button" className="btn btn--primary" onClick={load}>Retry</button>
      </div>
    );
  } else if (!counts) {
    body = <div className="dashboard__state"><Spinner label="Loading dashboard" /></div>;
  } else {
    body = (
      <section className="stat-grid" aria-label="Dashboard">
        <StatCard label="Total Parcels" value={counts.parcels} to="/parcels" icon={<Package />} tone="accent" />
        <StatCard label="Total Staff" value={counts.staff} to="/employees" icon={<Users />} tone="info" />
        <StatCard label="Total Vehicle" value={counts.vehicles} to="/vehicles" icon={<Truck />} tone="success" />
        <StatCard label="Total Customer" value={counts.customers} to="/members" icon={<Contact />} tone="warning" />
        <StatCard label="Expiry Details" to="/vehicles/expiry" icon={<CalendarClock />} tone="danger" />
      </section>
    );
  }

  return (
    <>
      <PageHeader title="Dashboard" />
      {body}
    </>
  );
}
