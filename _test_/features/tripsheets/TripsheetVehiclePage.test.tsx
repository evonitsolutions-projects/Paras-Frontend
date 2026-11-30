import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TripsheetVehiclePage } from '../../../src/features/tripsheets/pages/TripsheetVehiclePage';
import { notify } from '../../../src/utils/notify';
import { renderRoutes } from '../renderPage';
import { api } from '../../helpers/mockApi';
import { PARCELS, VEHICLES, trip } from '../../fixtures/parcels';

vi.mock('../../../src/utils/notify', () => ({ notify: { success: vi.fn(), error: vi.fn() } }));

const ROWS = [
  { ...trip({ id: 51, parcelId: 103, assignedDate: '2026-11-21' }), parcel: PARCELS[0] },
  { ...trip({ id: 50, parcelId: 101, assignedDate: '2026-11-20' }), parcel: PARCELS[2] },
];

/** GET /tripsheets/vehicle/1?from&to filters ROWS by assigned date like the backend. */
function mockVehicleTrips() {
  api.get('/vehicles/1', VEHICLES[0]);
  api.get('/tripsheets/vehicle/1', (req) => {
    const { from, to } = req.params as { from: string; to: string };
    return [200, { vehicleId: 1, from, to, rows: ROWS.filter((r) => r.assignedDate >= from && r.assignedDate <= to) }];
  });
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 10, 21, 12));
  vi.clearAllMocks();
  mockVehicleTrips();
});
afterEach(() => vi.useRealTimers());

const mount = () => renderRoutes([
  { path: '/tripsheets/vehicle/:id', element: <TripsheetVehiclePage /> },
  { path: '/tripsheets', element: <div>tripsheets list</div> },
], '/tripsheets/vehicle/1');

describe('TripsheetVehiclePage (view_vehicle_all_parcel)', () => {
  it('shows the vehicle title, today-only filter and the 9 columns with Parcel Date = assigned date', async () => {
    mount();
    expect(await screen.findByText('MH12AB1234')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('MH12AB1234 Tripsheets');
    expect(screen.getByLabelText('From')).toHaveValue('2026-11-21');
    expect(screen.getByLabelText('To')).toHaveValue('2026-11-21');
    expect(screen.getByRole('button', { name: 'View Report' })).toBeInTheDocument();
    const del = await screen.findByRole('button', { name: 'Delete 103' });
    expect(api.last('get', '/tripsheets/vehicle/1')?.params).toEqual({ from: '2026-11-21', to: '2026-11-21' });
    expect(within(screen.getByRole('table')).getAllByRole('columnheader').map((th) => th.textContent?.trim())).toEqual([
      'LR no', 'Client Name', 'From Address', 'Consignee Name', 'To Address', 'Parcel Date', 'No Of Packages', 'Total Amount', 'Action',
    ]);
    const cells = within(del.closest('tr')!).getAllByRole('cell');
    expect(cells[0]).toHaveTextContent('103');
    expect(cells[1]).toHaveTextContent('Kumar Electricals');
    expect(cells[5]).toHaveTextContent('2026-11-21');
    expect(cells[7]).toHaveTextContent('560');
  });

  it('applies the date range on View Report', async () => {
    mount();
    await screen.findByRole('button', { name: 'Delete 103' });
    expect(screen.queryByRole('button', { name: 'Delete 101' })).toBeNull();
    const from = screen.getByLabelText('From');
    await userEvent.clear(from);
    await userEvent.type(from, '2026-11-20');
    await userEvent.click(screen.getByRole('button', { name: 'View Report' }));
    expect(await screen.findByRole('button', { name: 'Delete 101' })).toBeInTheDocument();
    expect(api.last('get', '/tripsheets/vehicle/1')?.params).toEqual({ from: '2026-11-20', to: '2026-11-21' });
  });

  it('removing a parcel cancels its tripsheet row (DELETE /tripsheets/:id) and goes to the tripsheets list', async () => {
    api.delete('/tripsheets/51', { parcelId: 103 }, 200);
    mount();
    await userEvent.click(await screen.findByRole('button', { name: 'Delete 103' }));
    await userEvent.click(within(screen.getByRole('dialog', { name: 'do you want to delete...?' })).getByRole('button', { name: 'OK' }));
    expect(await screen.findByText('tripsheets list')).toBeInTheDocument();
    expect(notify.success).toHaveBeenCalledWith('Record Deleted..');
    expect(api.calls('delete', '/tripsheets/51')).toHaveLength(1);
  });

  it('shows the backend message when the cancel fails and stays on the page', async () => {
    api.fail('delete', '/tripsheets/51', 404, 'Tripsheet not found');
    mount();
    await userEvent.click(await screen.findByRole('button', { name: 'Delete 103' }));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'OK' }));
    await vi.waitFor(() => expect(notify.error).toHaveBeenCalledWith('Tripsheet not found'));
    expect(screen.queryByText('tripsheets list')).toBeNull();
  });

  it('shows the load error with the backend message', async () => {
    api.fail('get', '/tripsheets/vehicle/1', 500, 'Database unavailable');
    mount();
    expect(await screen.findByText('Database unavailable')).toBeInTheDocument();
  });
});
