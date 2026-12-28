import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CitiesPage } from '../../../src/features/cities/pages/CitiesPage';
import { MaterialsPage } from '../../../src/features/materials/pages/MaterialsPage';
import { renderPage } from '../renderPage';
import { api } from '../../helpers/mockApi';

vi.mock('../../../src/utils/notify', () => ({ notify: { success: vi.fn(), error: vi.fn() } }));

describe('CitiesPage', () => {
  it('adds a city and shows who added and last changed it', async () => {
    api.get('/cities', [{ id: 1, name: 'KITTUR', addedBy: 'm1@x.test', updatedBy: 'm2@x.test', updatedAt: '2026-12-28 10:00:00' }]);
    api.post('/cities', { id: 2, name: 'BEEDI' }, 201);
    renderPage(<CitiesPage />);
    expect(await screen.findByText('KITTUR')).toBeInTheDocument();
    expect(screen.getByText('m1@x.test')).toBeInTheDocument();
    expect(screen.getByText('m2@x.test (2026-12-28 10:00:00)')).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText(/^City Name/), 'BEEDI');
    await userEvent.click(screen.getByRole('button', { name: 'Submit' }));
    await vi.waitFor(() => expect(api.last('post', '/cities')?.body).toEqual({ name: 'BEEDI' }));
  });

  it('edits a city name in the row', async () => {
    api.get('/cities', [{ id: 1, name: 'KITTUR' }]);
    api.put('/cities/1', { id: 1, name: 'KITTUR2' });
    renderPage(<CitiesPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Edit KITTUR' }));
    const input = within(screen.getByRole('table')).getByLabelText('City Name');
    await userEvent.clear(input);
    await userEvent.type(input, 'KITTUR2');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await vi.waitFor(() => expect(api.last('put', '/cities/1')?.body).toEqual({ name: 'KITTUR2' }));
  });
});

describe('MaterialsPage edit', () => {
  it('edits a material name in the row', async () => {
    api.get('/materials', [{ id: 4, name: 'BOX' }]);
    api.put('/materials/4', { id: 4, name: 'BAG' });
    renderPage(<MaterialsPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Edit BOX' }));
    const input = within(screen.getByRole('table')).getByLabelText('Material Name');
    await userEvent.clear(input);
    await userEvent.type(input, 'BAG');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await vi.waitFor(() => expect(api.last('put', '/materials/4')?.body).toEqual({ name: 'BAG' }));
  });
});

describe('stamp columns by role', () => {
  it('a manager sees Added By only; no Last Updated', async () => {
    const { AuthContext } = await import('../../../src/auth/AuthContext');
    const { render } = await import('@testing-library/react');
    const { MemoryRouter } = await import('react-router-dom');
    const { ConfirmProvider } = await import('../../../src/components/ConfirmDialog');
    const manager = {
      status: 'authenticated' as const, isAuthenticated: true, user: { id: 11, email: 'm1@x.test', username: 'm1@x.test', role: 'manager' },
      login: async () => true, logout: async () => undefined,
    };
    api.get('/cities', [{ id: 1, name: 'KITTUR', addedBy: 'm1@x.test' }]);
    render(<AuthContext.Provider value={manager}><ConfirmProvider><MemoryRouter><CitiesPage /></MemoryRouter></ConfirmProvider></AuthContext.Provider>);
    await screen.findByText('KITTUR');
    const heads = within(screen.getByRole('table')).getAllByRole('columnheader').map((h) => h.textContent);
    expect(heads).toContain('Added By');
    expect(heads).not.toContain('Last Updated');
    expect(screen.queryByRole('button', { name: /^Delete/ })).toBeNull();
  });
});
