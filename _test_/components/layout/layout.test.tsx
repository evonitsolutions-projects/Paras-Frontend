import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../../../src/auth/AuthContext';
import { ThemeProvider } from '../../../src/theme/ThemeContext';
import { AppLayout } from '../../../src/components/layout/AppLayout';
import { Sidebar } from '../../../src/components/layout/Sidebar';
import { menuConfig, flattenMenu } from '../../../src/components/layout/menuConfig';
import { api } from '../../helpers/mockApi';

const renderLayout = (path = '/', user?: { id: number; email: string; username: string; role?: string }) => {
  api.login(user);
  return render(
    <ThemeProvider>
      <AuthProvider>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route path="/login" element={<div>login page</div>} />
            <Route element={<AppLayout />}>
              <Route path="*" element={<div>page body</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    </ThemeProvider>,
  );
};

describe('menuConfig (side_nav.php)', () => {
  it('has the exact legacy 7 entries, labels, order and targets', () => {
    const shape = menuConfig.map((e) => ('items' in e ? [e.label, e.items.map((i) => [i.label, i.to])] : [e.label, e.to]));
    expect(shape).toEqual([
      ['Dashboard', '/'],
      ['Daily Book', [['Add New Parcel', '/parcels/new'], ['Day Book', '/parcels'], ['Tripsheets', '/tripsheets'], ['Add Member', '/members'], ['Add Material', '/materials']]],
      ['Vehicle Management', [['Add Vehicle', '/vehicles/new'], ['View Vehicle', '/vehicles']]],
      ['Staff Management', [['Add/View Employee', '/employees'], ['Add/View Attendance', '/attendance'], ['Add/View Department', '/departments'], ['Add/View Position', '/positions']]],
      ['Salary', [['Give Salary', '/salary/new'], ['Advance Payment', '/salary/advance'], ['View Salary Details', '/salary/details']]],
      ['CRM', [['Add Customer In Group', '/groups/members'], ['Create Group', '/groups'], ['Send Messages', '/sms/send'], ['Sent Messages', '/sms/sent']]],
      ['Report', [['Day Book', '/reports/daybook'], ['Tripsheets', '/reports/tripsheets'], ['Individual Parcel Report', '/reports/individual'], ['Destination Report', '/reports/destination'], ['New Destination Report', '/reports/destination-new'], ['cross Report', '/reports/cross']]],
    ]);
  });
  it('has a unique path per link except none', () => {
    const paths = flattenMenu(menuConfig).map((l) => l.to);
    expect(new Set(paths).size).toBe(paths.length);
  });
});

describe('Sidebar', () => {
  const renderSidebar = (path = '/') => render(
    <MemoryRouter initialEntries={[path]}>
      <Sidebar open={false} onClose={() => {}} />
    </MemoryRouter>,
  );

  it('shows the ADMIN brand and renders groups from config as collapsible buttons', () => {
    renderSidebar();
    expect(screen.getByText('ADMIN')).toBeInTheDocument();
    for (const g of menuConfig.filter((e) => 'items' in e)) {
      expect(screen.getByRole('button', { name: g.label })).toBeInTheDocument();
    }
    expect(screen.getByRole('link', { name: 'Dashboard' })).toBeInTheDocument();
  });

  it('expands and collapses a group', async () => {
    renderSidebar();
    const btn = screen.getByRole('button', { name: 'Report' });
    expect(btn).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(btn);
    expect(btn).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('link', { name: 'cross Report' })).toBeInTheDocument();
    await userEvent.click(btn);
    expect(screen.queryByRole('link', { name: 'cross Report' })).not.toBeInTheDocument();
  });

  it('marks active link and auto-expands its group', () => {
    renderSidebar('/parcels/new');
    expect(screen.getByRole('link', { name: 'Add New Parcel' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Day Book' })).not.toHaveAttribute('aria-current');
  });

  it('applies open class for mobile drawer and calls onClose from backdrop', async () => {
    const onClose = vi.fn();
    const { container } = render(
      <MemoryRouter>
        <Sidebar open onClose={onClose} />
      </MemoryRouter>,
    );
    expect(container.querySelector('aside')).toHaveClass('sidebar--open');
    await userEvent.click(screen.getByTestId('sidebar-backdrop'));
    expect(onClose).toHaveBeenCalled();
  });
});

describe('AppLayout', () => {
  it('renders navbar, sidebar and page outlet', () => {
    renderLayout('/');
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: /main/i })).toBeInTheDocument();
    expect(screen.getByText('page body')).toBeInTheDocument();
  });

  it('toggles theme from navbar', async () => {
    renderLayout('/');
    const html = document.documentElement;
    const before = html.getAttribute('data-theme');
    await userEvent.click(screen.getByRole('button', { name: /switch to (dark|light) theme/i }));
    expect(html.getAttribute('data-theme')).not.toBe(before);
  });

  it('has the legacy navbar: title link, fullscreen toggle and a user menu with only Logout', async () => {
    renderLayout('/');
    expect(screen.getByRole('link', { name: 'Transport Management System' })).toHaveAttribute('href', '/');
    const user = await screen.findByRole('button', { name: /user menu/i });
    await waitFor(() => expect(user).toHaveTextContent('Admin'));
    await userEvent.click(user);
    expect(within(screen.getByRole('menu')).getAllByRole('menuitem').map((i) => i.textContent)).toEqual(['Logout']);
    expect(screen.getByLabelText('Signed in as Admin')).toHaveTextContent('admin@example.test');
  });

  it('shows Manager (with the login name) when a manager is signed in, Admin otherwise', async () => {
    renderLayout('/parcels', { id: 7, email: 'mgr@example.test', username: 'mgr@example.test', role: 'manager' });
    const user = await screen.findByRole('button', { name: /user menu/i });
    await waitFor(() => expect(user).toHaveTextContent('Manager'));
    expect(user).toHaveTextContent('mgr@example.test');
    expect(user).not.toHaveTextContent('Admin');
    await userEvent.click(user);
    expect(screen.getByLabelText('Signed in as Manager')).toBeInTheDocument();
  });

  it('toggles fullscreen from the navbar', async () => {
    const request = vi.fn().mockResolvedValue(undefined);
    const exit = vi.fn().mockResolvedValue(undefined);
    document.documentElement.requestFullscreen = request;
    document.exitFullscreen = exit;
    renderLayout('/');
    await userEvent.click(screen.getByRole('button', { name: /toggle fullscreen/i }));
    expect(request).toHaveBeenCalled();
  });

  it('logs out via user menu', async () => {
    renderLayout('/');
    await userEvent.click(screen.getByRole('button', { name: /user menu/i }));
    const menu = screen.getByRole('menu');
    await userEvent.click(within(menu).getByRole('menuitem', { name: 'Logout' }));
    expect(await screen.findByText('login page')).toBeInTheDocument();
    expect(api.calls('post', '/auth/logout')).toHaveLength(1);
  });

  it('opens mobile drawer via hamburger', async () => {
    const { container } = renderLayout('/');
    expect(container.querySelector('aside')).not.toHaveClass('sidebar--open');
    await userEvent.click(screen.getByRole('button', { name: /open menu/i }));
    expect(container.querySelector('aside')).toHaveClass('sidebar--open');
  });
});
