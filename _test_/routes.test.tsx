import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { AuthProvider } from '../src/auth/AuthContext';
import { ThemeProvider } from '../src/theme/ThemeContext';
import { ConfirmProvider } from '../src/components/ConfirmDialog';
import { appRoutes } from '../src/routes';
import { api } from './helpers/mockApi';
import { mockMasters } from './fixtures/masters';

const renderAt = (path: string, loggedIn: boolean) => {
  if (loggedIn) api.login();
  const router = createMemoryRouter(appRoutes, { initialEntries: [path] });
  return render(
    <ThemeProvider>
      <AuthProvider>
        <ConfirmProvider>
          <RouterProvider router={router} />
        </ConfirmProvider>
      </AuthProvider>
    </ThemeProvider>,
  );
};

// Backend answers for the pages already on the API (dashboard, masters).
beforeEach(() => {
  api.get('/dashboard', { parcels: 1, staff: 2, vehicles: 3, customers: 4 });
  mockMasters();
});

describe('routes', () => {
  it.each(['/', '/parcels', '/reports/daybook', '/nope'])('logged-out %s redirects to login', async (p) => {
    renderAt(p, false);
    expect(await screen.findByRole('heading', { name: 'ADMIN LOG IN' })).toBeInTheDocument();
  });

  it('shows login page at /login', () => {
    renderAt('/login', false);
    expect(screen.getByRole('button', { name: 'Login' })).toBeInTheDocument();
  });

  it('logged-in renders layout with the real dashboard', async () => {
    renderAt('/', true);
    expect(await screen.findByRole('navigation', { name: /main/i })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { level: 1, name: 'Dashboard' })).toBeInTheDocument();
    expect(await screen.findByRole('region', { name: /dashboard/i })).toBeInTheDocument();
    expect(screen.queryByText(/coming soon/i)).toBeNull();
    expect(document.title).toBe('Dashboard | Paras Roadlines');
  });

  it.each([
    ['/sms/send', 'Send Message'],
    ['/sms/sent', 'Sent Messages'],
    ['/sms/sent/all?date=2026-11-12%2016:05:00', 'All SMS Numbers'],
    ['/sms/sent/individual?date=2026-11-12%2016:05:00', 'Individual SMS Numbers'],
    ['/reports/daybook', 'Day Book'],
    ['/reports/daybook/view', 'View Day Book Report'],
    ['/reports/daybook/print', 'Print Day Book Report'],
    ['/reports/tripsheets', 'Tripsheet Report'],
    ['/reports/tripsheets/1', 'View Tripsheets Report'],
    ['/reports/tripsheets/1/print', 'Print Tripsheet Report'],
    ['/reports/individual', 'Individual Parcel Report'],
    ['/reports/destination', 'Destination Report'],
    ['/reports/destination-new', 'New Destination Report'],
    ['/reports/cross', 'Individual cross Report'],
  ])('renders the real report/SMS page for %s inside the layout', async (path, title) => {
    renderAt(path, true);
    expect(await screen.findByRole('heading', { level: 1, name: title })).toBeInTheDocument();
    expect(screen.queryByText(/coming soon/i)).toBeNull();
  });

  it.each([
    ['/parcels', 'Parcel List'],
    ['/parcels/new', 'Add Parcel'],
    ['/parcels/12/edit', 'Update Parcel Details'],
    ['/parcels/12/print', 'Print Parcel'],
  ])('renders the real parcel page for %s inside the layout', async (path, title) => {
    renderAt(path, true);
    expect(await screen.findByRole('heading', { level: 1, name: title })).toBeInTheDocument();
    expect(screen.queryByText(/coming soon/i)).toBeNull();
  });

  it.each([
    ['/vehicles', 'Vehical List'],
    ['/vehicles/new', 'Add Vehicle'],
    ['/vehicles/3/edit', 'Update Vehicle'],
    ['/vehicles/expiry', 'Expiry Details List'],
    ['/tripsheets', 'Vehicle Tripsheets'],
    ['/tripsheets/new', 'Assign Parcels To Vehicle'],
    ['/tripsheets/vehicle/1', 'View Tripsheets'],
    ['/tripsheets/print', 'Print Tripsheet'],
  ])('renders the real vehicle/tripsheet page for %s inside the layout', async (path, title) => {
    renderAt(path, true);
    expect(await screen.findByRole('heading', { level: 1, name: title })).toBeInTheDocument();
    expect(screen.queryByText(/coming soon/i)).toBeNull();
  });

  it.each([
    ['/employees', 'Employee List'],
    ['/employees/new', 'Add Employee'],
    ['/employees/3/edit', 'Update Employee Details'],
    ['/attendance', 'View Attendence'],
    ['/attendance/new', 'Add Attendance'],
    ['/attendance/3?from=2026-11-01&to=2026-11-21', 'Employee Attendence'],
    ['/salary/advance', 'Advance Payment List'],
    ['/salary/advance/new', 'Advance Payment'],
    ['/salary/new', 'Give Salary To Employee'],
    ['/salary/details', 'View Salary Details'],
  ])('renders the real HR page for %s inside the layout', async (path, title) => {
    renderAt(path, true);
    expect(await screen.findByRole('heading', { level: 1, name: title })).toBeInTheDocument();
    expect(screen.queryByText(/coming soon/i)).toBeNull();
  });

  it.each([
    ['/members', 'Add Customer'],
    ['/members/1/edit', 'Update Member Details'],
    ['/materials', 'Add Material'],
    ['/groups', 'Create Group'],
    ['/groups/1/edit', 'Update Group'],
    ['/groups/members', 'Add Member in Group'],
    ['/departments', 'Add Department'],
    ['/departments/1/edit', 'Update Department'],
    ['/positions', 'Add Position'],
    ['/positions/1/edit', 'Update Position'],
  ])('renders the master page for %s inside the layout', async (path, title) => {
    renderAt(path, true);
    expect(await screen.findByRole('heading', { level: 1, name: title })).toBeInTheDocument();
  });

  it.each(['/customers', '/groups/1/members'])('dropped route %s is a 404', async (path) => {
    renderAt(path, true);
    expect(await screen.findByRole('heading', { name: /page not found/i })).toBeInTheDocument();
  });

  it('logged-in unknown path shows 404 inside layout', async () => {
    renderAt('/does/not/exist', true);
    expect(await screen.findByRole('heading', { name: /page not found/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /back to dashboard/i })).toHaveAttribute('href', '/');
    expect(screen.getByRole('navigation', { name: /main/i })).toBeInTheDocument();
  });
});
