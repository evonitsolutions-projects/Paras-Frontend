import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DashboardPage } from '../../../src/features/dashboard/pages/DashboardPage';
import { renderPage } from '../renderPage';
import { api } from '../../helpers/mockApi';

const COUNTS = { parcels: 89012, staff: 14, vehicles: 37, customers: 544 };

describe('DashboardPage (home.php)', () => {
  it('shows a loading spinner first', () => {
    api.pending('/dashboard');
    renderPage(<DashboardPage />);
    expect(screen.getByRole('status', { name: /loading/i })).toBeInTheDocument();
  });

  it('renders exactly the five legacy tiles with the GET /dashboard counts and links', async () => {
    api.get('/dashboard', COUNTS);
    renderPage(<DashboardPage />);
    const tiles = await screen.findByRole('region', { name: /dashboard/i });
    const links = within(tiles).getAllByRole('link');
    expect(links).toHaveLength(5);
    const expected: [RegExp, string, number | null][] = [
      [/Total Parcels/, '/parcels', COUNTS.parcels],
      [/Total Staff/, '/employees', COUNTS.staff],
      [/Total Vehicle/, '/vehicles', COUNTS.vehicles],
      [/Total Customer/, '/members', COUNTS.customers],
      [/Expiry Details/, '/vehicles/expiry', null],
    ];
    expected.forEach(([label, href, count], i) => {
      expect(links[i]).toHaveTextContent(label);
      expect(links[i]).toHaveAttribute('href', href);
      if (count !== null) expect(links[i].textContent?.replace(/\D/g, '')).toBe(String(count));
      else expect(links[i].textContent).toBe('Expiry Details');
    });
    expect(api.calls('get', '/dashboard')).toHaveLength(1);
  });

  it('has no extras: no chart, tables, recent list or quick actions', async () => {
    api.get('/dashboard', COUNTS);
    renderPage(<DashboardPage />);
    await screen.findByRole('region', { name: /dashboard/i });
    expect(screen.queryByRole('img')).toBeNull();
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.queryByText(/recent|quick actions|pending amount|unassigned/i)).toBeNull();
  });

  it('shows an error with retry when loading fails', async () => {
    api.fail('get', '/dashboard', 500, 'Internal error');
    renderPage(<DashboardPage />);
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(/could not load/i);
    api.get('/dashboard', COUNTS);
    await userEvent.click(within(alert).getByRole('button', { name: /retry/i }));
    expect(await screen.findByRole('region', { name: /dashboard/i })).toBeInTheDocument();
  });
});
