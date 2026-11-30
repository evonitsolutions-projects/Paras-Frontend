import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { VehicleExpiryPage } from '../../../src/features/vehicles/pages/VehicleExpiryPage';
import { notify } from '../../../src/utils/notify';
import { renderPage } from '../renderPage';
import { api } from '../../helpers/mockApi';
import { VEHICLES } from '../../fixtures/hr';

vi.mock('../../../src/utils/notify', () => ({ notify: { success: vi.fn(), error: vi.fn() } }));

const EXPIRY = VEHICLES.map(({ id, vehicleNo, ownerName, rcEx, insuranceEx, licenseEx, pucEx, rcBook, insurance, license, puc }) => ({
  id, vehicleNo, ownerName, rcEx, insuranceEx, licenseEx, pucEx, rcBook, insurance, license, puc,
}));

beforeEach(() => { vi.clearAllMocks(); api.get('/vehicles/expiry', EXPIRY); });

describe('VehicleExpiryPage (view_expiry)', () => {
  it('has the legacy heading and exactly the 7 columns', async () => {
    renderPage(<VehicleExpiryPage />);
    expect(screen.getByRole('heading', { level: 1, name: 'Expiry Details List' })).toBeInTheDocument();
    await screen.findByText('MH12AB1234');
    expect(within(screen.getByRole('table')).getAllByRole('columnheader').map((th) => th.textContent?.trim())).toEqual([
      'Sr.No', 'Vehicle. No', 'Owner Name', 'RC Book Expiry', 'Insurance Expiry', 'Licence Expiry', 'PUC Expiry',
    ]);
  });

  it('shows a date with a download link per document, each pointing at its own authed document route', async () => {
    renderPage(<VehicleExpiryPage />);
    const v = VEHICLES[0]!;
    const cells = within((await screen.findByText(v.vehicleNo)).closest('tr')!).getAllByRole('cell');
    const link = (i: number) => within(cells[i]!).getByRole('link', { name: 'download' });
    expect(cells[0]).toHaveTextContent('1');
    expect(cells[3]).toHaveTextContent(v.rcEx);
    expect(link(3).getAttribute('href')).toMatch(/\/vehicles\/1\/documents\/rcBook$/);
    expect(cells[4]).toHaveTextContent(v.insuranceEx);
    expect(link(4).getAttribute('href')).toMatch(/\/vehicles\/1\/documents\/insurance$/);
    expect(cells[5]).toHaveTextContent(v.licenseEx);
    expect(link(5).getAttribute('href')).toMatch(/\/vehicles\/1\/documents\/license$/);
    expect(cells[6]).toHaveTextContent(v.pucEx);
    expect(link(6).getAttribute('href')).toMatch(/\/vehicles\/1\/documents\/puc$/);
    expect(link(4)).toHaveAttribute('download');
  });

  it('clicking download fetches the file through the API (cookie) and a failure is a toast', async () => {
    api.fail('get', '/vehicles/1/documents/puc', 404, 'Document not found');
    renderPage(<VehicleExpiryPage />);
    const cells = within((await screen.findByText('MH12AB1234')).closest('tr')!).getAllByRole('cell');
    await userEvent.click(within(cells[6]!).getByRole('link', { name: 'download' }));
    await waitFor(() => expect(notify.error).toHaveBeenCalledWith('Document not found'));
    expect(api.last('get', '/vehicles/1/documents/puc')?.config.responseType).toBe('blob');
  });

  it('lists every vehicle, shows no badges, and omits the link when no file is stored', async () => {
    renderPage(<VehicleExpiryPage />);
    await screen.findByText(VEHICLES[0]!.vehicleNo);
    expect(screen.getByText(/^Showing /)).toHaveTextContent(`of ${VEHICLES.length}`);
    expect(screen.queryByText(/days? (left|ago)|expires today/i)).toBeNull();
    const noIns = VEHICLES.find((v) => v.insurance === '')!;
    await userEvent.type(screen.getByRole('searchbox'), noIns.vehicleNo);
    const cells = within((await screen.findByText(noIns.vehicleNo)).closest('tr')!).getAllByRole('cell');
    expect(cells[4]).toHaveTextContent(noIns.insuranceEx);
    expect(within(cells[4]!).queryByRole('link')).toBeNull();
  });

  it('shows the backend error with Retry', async () => {
    api.fail('get', '/vehicles/expiry', 500, 'Database unavailable');
    renderPage(<VehicleExpiryPage />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Database unavailable');
    api.get('/vehicles/expiry', EXPIRY);
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('MH12AB1234')).toBeInTheDocument();
  });
});
