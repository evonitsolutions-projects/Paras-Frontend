import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthContext } from '../../src/auth/AuthContext';
import { RoleGuard, managerMayOpen } from '../../src/auth/RoleGuard';
import { Sidebar } from '../../src/components/layout/Sidebar';
import { flattenMenu, menuFor } from '../../src/components/layout/menuConfig';

const value = (role: string) => ({
  status: 'authenticated' as const, isAuthenticated: true, user: { id: 1, email: 'a@b.c', username: 'a@b.c', role },
  login: async () => true, logout: async () => undefined,
});

function at(path: string, role: string) {
  render(
    <AuthContext.Provider value={value(role)}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route element={<RoleGuard />}>
            <Route path="/" element={<div>DASHBOARD</div>} />
            <Route path="/parcels" element={<div>PARCELS</div>} />
            <Route path="/tripsheets" element={<div>TRIPSHEETS</div>} />
            <Route path="/activity" element={<div>ACTIVITY</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

describe('manager pages', () => {
  it('allows only parcels and the Day Book report', () => {
    for (const ok of ['/parcels', '/parcels/new', '/parcels/12/edit', '/parcels/12/print', '/reports/daybook', '/reports/daybook/view', '/reports/daybook/print', '/cities', '/members', '/members/3/edit', '/materials', '/returns']) {
      expect(managerMayOpen(ok), ok).toBe(true);
    }
    for (const no of ['/', '/tripsheets', '/reports/tripsheets', '/vehicles', '/employees', '/activity', '/parcels/x/edit', '/reports/cross']) {
      expect(managerMayOpen(no), no).toBe(false);
    }
  });

  it('sends a manager from the dashboard, tripsheets and the activity log to the parcel list', () => {
    for (const p of ['/', '/tripsheets', '/activity']) {
      at(p, 'manager');
      expect(screen.getByText('PARCELS')).toBeInTheDocument();
      document.body.innerHTML = '';
    }
  });

  it('lets an admin open them', () => {
    at('/activity', 'admin');
    expect(screen.getByText('ACTIVITY')).toBeInTheDocument();
  });
});

describe('menu by role', () => {
  it('manager: parcels, shared city / customer / material lists, returned parcels and the Day Book report; no tripsheets', () => {
    const links = flattenMenu(menuFor('manager')).map((l) => l.to);
    expect(links).toEqual(['/parcels/new', '/parcels', '/cities', '/members', '/materials', '/returns', '/reports/daybook']);
  });

  it('admin: everything, plus the Activity Log', () => {
    const links = flattenMenu(menuFor('admin')).map((l) => l.to);
    expect(links).toEqual(expect.arrayContaining(['/', '/activity', '/returns', '/tripsheets', '/vehicles', '/reports/tripsheets']));
  });

  it('the sidebar shows the manager menu to a manager', () => {
    render(
      <AuthContext.Provider value={value('manager')}>
        <MemoryRouter><Sidebar open={false} onClose={() => undefined} /></MemoryRouter>
      </AuthContext.Provider>,
    );
    expect(screen.queryByText('Vehicle Management')).not.toBeInTheDocument();
    expect(screen.queryByText('Activity Log')).not.toBeInTheDocument();
    expect(screen.getByText('Daily Book')).toBeInTheDocument();
  });
});
