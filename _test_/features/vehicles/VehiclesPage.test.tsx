import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { VehiclesPage } from '../../../src/features/vehicles/pages/VehiclesPage';
import { notify } from '../../../src/utils/notify';
import { renderPage } from '../renderPage';
import { api } from '../../helpers/mockApi';
import { VEHICLES } from '../../fixtures/hr';

vi.mock('../../../src/utils/notify', () => ({ notify: { success: vi.fn(), error: vi.fn() } }));

/** GET /vehicles filtered by register date like the backend; DELETE removes. */
function mockVehicles() {
  const state = { rows: structuredClone(VEHICLES) };
  api.get('/vehicles', (req) => {
    const { from, to } = req.params as { from?: string; to?: string };
    return [200, state.rows.filter((v) => (!from || v.registerDate >= from) && (!to || v.registerDate <= to))];
  });
  api.delete(/^\/vehicles\/\d+$/, (req) => {
    state.rows = state.rows.filter((v) => v.id !== Number(req.url.split('/')[2]));
    return [204];
  });
  return state;
}

beforeEach(() => { vi.clearAllMocks(); });

const bodyRows = () => within(screen.getByRole('table')).getAllByRole('row').slice(1);

describe('VehiclesPage (view_vehicle)', () => {
  it('has the legacy heading, add link and exactly the 10 columns', async () => {
    mockVehicles();
    renderPage(<VehiclesPage />);
    expect(screen.getByRole('heading', { level: 1, name: 'Vehical List' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '+ Add New Vehicle' })).toHaveAttribute('href', '/vehicles/new');
    await screen.findByText('MH12AB1234');
    expect(within(screen.getByRole('table')).getAllByRole('columnheader').map((th) => th.textContent?.trim())).toEqual([
      'Sr.No', 'Vehicle. No', 'Vehicle Type', 'Chesis No', 'Owner Name', 'Brand', 'Contact', 'Reg. Date', 'Capacity', 'Action',
    ]);
  });

  it('puts Reg. Date and Capacity under the right headers and has edit/delete actions', async () => {
    mockVehicles();
    renderPage(<VehiclesPage />);
    const row = (await screen.findByText('MH12AB1234')).closest('tr')!;
    const cells = within(row).getAllByRole('cell').map((c) => c.textContent);
    expect(cells.slice(0, 9)).toEqual(['1', 'MH12AB1234', 'Tempo', 'MA3EWDE1S00100001', 'Ramesh Patel', 'Tata', '9825012345', '2022-04-12', '1 Ton']);
    expect(within(row).getByRole('link', { name: 'Edit MH12AB1234' })).toHaveAttribute('href', '/vehicles/1/edit');
    expect(within(row).getByRole('button', { name: 'Delete MH12AB1234' })).toBeInTheDocument();
  });

  it('filters by registration date on the server only after View Report, with empty dates by default', async () => {
    mockVehicles();
    renderPage(<VehiclesPage />);
    await screen.findByText('MH12AB1234');
    expect(api.last('get', '/vehicles')?.params).toEqual({});
    expect(screen.getByLabelText('From')).toHaveValue('');
    expect(screen.getByLabelText('To')).toHaveValue('');
    expect(screen.getByLabelText('From')).not.toBeRequired();
    await userEvent.type(screen.getByLabelText('From'), '2023-01-01');
    await userEvent.type(screen.getByLabelText('To'), '2023-12-31');
    expect(bodyRows()).toHaveLength(VEHICLES.length);
    expect(api.calls('get', '/vehicles')).toHaveLength(1);
    await userEvent.click(screen.getByRole('button', { name: 'View Report' }));
    await waitFor(() => expect(bodyRows()).toHaveLength(2));
    expect(api.last('get', '/vehicles')?.params).toEqual({ from: '2023-01-01', to: '2023-12-31' });
    expect(screen.queryByText('MH12AB1234')).toBeNull();
    // still all 10 columns, including Action, while filtered
    expect(within(bodyRows()[0]!).getAllByRole('cell')).toHaveLength(10);
  });

  it('deletes only after the legacy modal is confirmed, with no alert', async () => {
    mockVehicles();
    renderPage(<VehiclesPage />);
    await screen.findByText('MH12AB1234');
    await userEvent.click(screen.getByRole('button', { name: 'Delete MH12AB1234' }));
    let dialog = screen.getByRole('dialog', { name: "Delete Vehicle Detail's" });
    expect(within(dialog).getByText('Do You Want To Delete This Data ?')).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'No' }));
    expect(screen.getByText('MH12AB1234')).toBeInTheDocument();
    expect(api.calls('delete')).toHaveLength(0);

    await userEvent.click(screen.getByRole('button', { name: 'Delete MH12AB1234' }));
    dialog = screen.getByRole('dialog');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Yes. Delete Data' }));
    await waitFor(() => expect(screen.queryByText('MH12AB1234')).toBeNull());
    expect(api.calls('delete', '/vehicles/1')).toHaveLength(1);
    expect(notify.success).not.toHaveBeenCalled();
  });

  it('shows the backend message when a delete is refused (vehicle used by tripsheets) and keeps the row', async () => {
    mockVehicles();
    api.fail('delete', '/vehicles/1', 409, 'Vehicle has tripsheet entries and cannot be deleted');
    renderPage(<VehiclesPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Delete MH12AB1234' }));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Yes. Delete Data' }));
    await waitFor(() => expect(notify.error).toHaveBeenCalledWith('Vehicle has tripsheet entries and cannot be deleted'));
    expect(screen.getByText('MH12AB1234')).toBeInTheDocument();
  });

  it('shows a loading state, then the backend error with Retry', async () => {
    api.pending('/vehicles');
    const { unmount } = renderPage(<VehiclesPage />);
    expect(await screen.findByRole('status')).toBeInTheDocument();
    unmount();
    api.fail('get', '/vehicles', 500, 'Database unavailable');
    renderPage(<VehiclesPage />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Database unavailable');
    expect(notify.error).toHaveBeenCalledWith('Database unavailable');
    mockVehicles();
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('MH12AB1234')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
