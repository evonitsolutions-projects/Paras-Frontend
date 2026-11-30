import { screen, waitFor, within } from '@testing-library/react';
import { TripsheetPrintPage } from '../../../src/features/tripsheets/pages/TripsheetPrintPage';
import { renderPage } from '../renderPage';
import { api } from '../../helpers/mockApi';
import { PARCELS } from '../../fixtures/parcels';

describe('TripsheetPrintPage (trip_to_vehicle_print)', () => {
  it('prints the 13-column table of every unassigned parcel and opens the print dialog on load', async () => {
    api.get('/tripsheets/unassigned', PARCELS.slice(0, 2));
    const print = vi.spyOn(window, 'print').mockImplementation(() => {});
    renderPage(<TripsheetPrintPage />);
    await screen.findByRole('cell', { name: '103' });
    const table = screen.getByRole('table');
    expect(within(table).getAllByRole('columnheader').map((th) => th.textContent)).toEqual([
      'LR NO', 'Parcel Date', 'Material', 'No Of Pkgs', 'Weight', 'Consigner', 'Consignee', 'From Address', 'To Address',
      'Total Amt', 'Total Amt Paid', 'Total Amt To Pay', 'Status Of Amt',
    ]);
    expect(within(table).getAllByRole('row')).toHaveLength(3);
    await waitFor(() => expect(print).toHaveBeenCalledTimes(1));
    print.mockRestore();
  });

  it('shows the backend message and does not print when loading fails', async () => {
    api.fail('get', '/tripsheets/unassigned', 500, 'Database unavailable');
    const print = vi.spyOn(window, 'print').mockImplementation(() => {});
    renderPage(<TripsheetPrintPage />);
    expect(await screen.findByText('Database unavailable')).toBeInTheDocument();
    expect(print).not.toHaveBeenCalled();
    print.mockRestore();
  });
});
