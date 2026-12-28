import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ReturnedParcelsPage } from '../../../src/features/returns/pages/ReturnedParcelsPage';
import { renderPage } from '../renderPage';
import { api } from '../../helpers/mockApi';

const row = (over: Record<string, unknown> = {}) => ({
  id: 1, parcelId: 90602, reason: 'consignee_refused', note: 'Shop shut', driverId: 10, driverName: 'Umesh Patil', vehicleNo: 'KA01',
  assignedDate: '2026-12-27', returnedAt: '2026-12-28T10:15:00.000Z', collected: 200, consignorName: 'SENDER', consigneeName: 'ANAND BOOK STALL',
  toCity: 'BAILUR', total: 510, unassigned: true, ...over,
});

beforeEach(() => {
  api.get('/returns/drivers', [{ id: 10, name: 'Umesh Patil' }, { id: 11, name: 'Other Driver' }]);
  api.get('/returns', { rows: [row(), row({ id: 2, parcelId: 90603, reason: 'damaged', note: '', collected: 0, unassigned: false })], total: 2, page: 1, limit: 25 });
});

describe('ReturnedParcelsPage', () => {
  it('lists returned parcels with reason, note, collected money and status', async () => {
    renderPage(<ReturnedParcelsPage />);
    expect(await screen.findByRole('link', { name: '90602' })).toBeInTheDocument();
    expect(screen.getAllByText('ANAND BOOK STALL', { selector: 'td' })).toHaveLength(2);
    expect(screen.getByRole('link', { name: '90602' })).toHaveAttribute('href', '/parcels/90602/print');
    expect(screen.getByText('Consignee refused', { selector: 'td' })).toBeInTheDocument();
    expect(screen.getByText('Shop shut')).toBeInTheDocument();
    expect(screen.getByText('₹200')).toBeInTheDocument();
    expect(screen.getByText('Waiting for a vehicle')).toBeInTheDocument();
    expect(screen.getByText('Sent out again')).toBeInTheDocument();
    expect(screen.getByText('Page 1 of 1 (2 returned)')).toBeInTheDocument();
  });

  it('filters by driver and reason', async () => {
    renderPage(<ReturnedParcelsPage />);
    await screen.findByRole('link', { name: '90602' });
    await userEvent.selectOptions(screen.getByLabelText('Driver'), screen.getByRole('option', { name: 'Other Driver' }));
    await userEvent.selectOptions(screen.getByLabelText('Reason'), screen.getByRole('option', { name: 'Parcel damaged' }));
    await userEvent.click(screen.getByRole('button', { name: 'Show' }));
    await vi.waitFor(() => expect(api.calls('get', '/returns').at(-1)?.params).toMatchObject({ driverId: 11, reason: 'damaged', page: 1 }));
  });

  it('shows an empty state', async () => {
    api.get('/returns', { rows: [], total: 0, page: 1, limit: 25 });
    renderPage(<ReturnedParcelsPage />);
    expect(await screen.findByText('No returned parcels')).toBeInTheDocument();
  });
});
