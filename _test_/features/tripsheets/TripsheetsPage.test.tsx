import { screen, within } from '@testing-library/react';
import { TripsheetsPage } from '../../../src/features/tripsheets/pages/TripsheetsPage';
import { renderPage } from '../renderPage';
import { api } from '../../helpers/mockApi';

const TOTALS = [
  { vehicleId: 2, vehicleNo: 'MH04FP1629', type: '407', ownerMobile: '9480536605', totalPackages: 41684, totalAmount: 1970688 },
  { vehicleId: 3, vehicleNo: 'KA25AA2237', type: 'DOST', ownerMobile: '9480536605', totalPackages: 2322, totalAmount: 116671 },
];

describe('TripsheetsPage (view_tripsheet)', () => {
  it('has the legacy heading and exactly the 7 columns', async () => {
    api.get('/tripsheets/vehicles', TOTALS);
    renderPage(<TripsheetsPage />);
    expect(screen.getByRole('heading', { level: 1, name: 'Vehicle Tripsheets' })).toBeInTheDocument();
    await screen.findAllByRole('link', { name: 'View' });
    expect(within(screen.getByRole('table')).getAllByRole('columnheader').map((th) => th.textContent)).toEqual([
      'SR.NO', 'Vehicle Number', 'Vehicle Type', 'Vehicle Owner Mobile', 'Total Packages', 'Total Amount', 'Action',
    ]);
  });

  it('shows one row per vehicle with the backend totals and a View link; no extras', async () => {
    api.get('/tripsheets/vehicles', TOTALS);
    renderPage(<TripsheetsPage />);
    const links = await screen.findAllByRole('link', { name: 'View' });
    expect(links).toHaveLength(2);
    const cells = within(links[0]!.closest('tr')!).getAllByRole('cell');
    expect(cells[0]).toHaveTextContent('2');
    expect(cells[1]).toHaveTextContent('MH04FP1629');
    expect(cells[2]).toHaveTextContent('407');
    expect(cells[3]).toHaveTextContent('9480536605');
    expect(cells[4]).toHaveTextContent('41684');
    expect(cells[5]).toHaveTextContent('1970688');
    expect(links[0]).toHaveAttribute('href', '/tripsheets/vehicle/2');
    expect(screen.queryByRole('link', { name: /new tripsheet|print/i })).toBeNull();
    expect(screen.queryByRole('searchbox')).toBeNull();
  });

  it('shows the backend message on a load error', async () => {
    api.fail('get', '/tripsheets/vehicles', 500, 'Database unavailable');
    renderPage(<TripsheetsPage />);
    expect(await screen.findByText('Database unavailable')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
  });
});
