import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import userEvent from '@testing-library/user-event';
import { ParcelsPage } from '../../../src/features/parcels/pages/ParcelsPage';
import { ConfirmProvider } from '../../../src/components/ConfirmDialog';
import { notify } from '../../../src/utils/notify';
import { renderPage } from '../renderPage';
import { api } from '../../helpers/mockApi';
import { MANY_PARCELS, TODAY, mockParcelList } from '../../fixtures/parcels';

vi.mock('../../../src/utils/notify', () => ({ notify: { success: vi.fn(), error: vi.fn() } }));

let backend: { rows: typeof MANY_PARCELS };
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 10, 21, 12));
  vi.clearAllMocks();
  backend = mockParcelList(MANY_PARCELS, api);
});
afterEach(() => vi.useRealTimers());

const footer = () => screen.getByText(/^Showing /);
const bodyRows = () => within(screen.getByRole('table')).getAllByRole('row').slice(1);
const listCalls = () => api.calls('get', '/parcels');
const lastList = () => api.last('get', '/parcels')!.params;
const searchBox = () => screen.getByRole('searchbox', { name: /search/i });
const ready = () => screen.findByText(/^Showing 1/);

describe('ParcelsPage (Day Book)', () => {
  it('has the Parcel List heading and exactly the 14 legacy columns', async () => {
    renderPage(<ParcelsPage />);
    await ready();
    expect(screen.getByRole('heading', { level: 1, name: 'Parcel List' })).toBeInTheDocument();
    const heads = within(screen.getByRole('table')).getAllByRole('columnheader').map((th) => th.textContent);
    expect(heads).toEqual([
      'LR NO', 'Parcel Date', 'Material', 'No Of Pkgs', 'Weight', 'Consigner', 'Consignee', 'From Address', 'To Address',
      'Total Amt', 'Total Amt Paid', 'Total Amt To Pay', 'Status Of Amt', 'Action',
    ]);
  });

  it('keeps Total Amt Paid, Total Amt To Pay and Action unsortable', async () => {
    renderPage(<ParcelsPage />);
    await ready();
    for (const name of ['Total Amt Paid', 'Total Amt To Pay', 'Action']) {
      expect(screen.queryByRole('button', { name })).toBeNull();
    }
    expect(screen.getByRole('button', { name: 'LR NO' })).toBeInTheDocument();
  });

  it('asks the server for one page of today, newest LR first (never the whole table)', async () => {
    renderPage(<ParcelsPage />);
    expect(screen.getByLabelText('From')).toHaveValue(TODAY);
    expect(screen.getByLabelText('To')).toHaveValue(TODAY);
    expect(screen.getByLabelText('To')).toHaveAttribute('max', TODAY);
    await vi.waitFor(() => expect(footer()).toHaveTextContent('of 30'));
    expect(lastList()).toEqual({ page: 1, limit: 25, sort: 'id', dir: 'desc', from: TODAY, to: TODAY });
    expect(listCalls()).toHaveLength(1);
    expect(bodyRows()).toHaveLength(25);
    expect(within(bodyRows()[0]!).getAllByRole('cell')[0]).toHaveTextContent('40');
  });

  it('pages and sorts on the server', async () => {
    renderPage(<ParcelsPage />);
    await vi.waitFor(() => expect(footer()).toHaveTextContent('of 30'));
    await userEvent.click(screen.getByRole('button', { name: /next/i }));
    await vi.waitFor(() => expect(lastList()).toMatchObject({ page: 2, limit: 25 }));
    await vi.waitFor(() => expect(bodyRows()).toHaveLength(5));
    await userEvent.click(screen.getByRole('button', { name: 'Total Amt' }));
    await vi.waitFor(() => expect(lastList()).toMatchObject({ page: 1, sort: 'total' }));
  });

  it('applies a new date range only when Search is clicked', async () => {
    renderPage(<ParcelsPage />);
    await vi.waitFor(() => expect(footer()).toHaveTextContent('of 30'));
    const from = screen.getByLabelText('From');
    await userEvent.clear(from);
    await userEvent.type(from, '2026-05-01');
    expect(listCalls()).toHaveLength(1);
    await userEvent.click(screen.getByRole('button', { name: 'Search' }));
    await vi.waitFor(() => expect(footer()).toHaveTextContent('of 40'));
    expect(lastList()).toMatchObject({ page: 1, from: '2026-05-01', to: TODAY });
  });

  it('global search is sent to the server (debounced) and ignores the date range', async () => {
    renderPage(<ParcelsPage />);
    await ready();
    await userEvent.type(searchBox(), 'Old Consignee');
    await vi.waitFor(() => expect(footer()).toHaveTextContent('of 1'));
    expect(lastList()).toMatchObject({ search: 'Old Consignee', page: 1 });
    expect(listCalls().filter((c) => c.params.search !== undefined)).toHaveLength(1);
    expect(screen.getByText('Old Consignee Zed')).toBeInTheDocument();
  });

  it('shows raw material and package strings, From Address and To Address', async () => {
    renderPage(<ParcelsPage />);
    const p = MANY_PARCELS[39]!;
    const cells = within(await screen.findByRole('row', { name: new RegExp(`^${p.id} `) })).getAllByRole('cell').map((c) => c.textContent);
    expect(cells.slice(0, 10)).toEqual([
      String(p.id), p.date, p.material, p.noOfPackage, p.weight, p.consignorName, p.consigneeName, p.consignorAddress, p.toCity, String(p.total),
    ]);
  });

  it('sums paid amounts into Total Amt Paid (not the legacy always-0) and unpaid into To Pay', async () => {
    renderPage(<ParcelsPage />);
    await ready();
    const cellsOf = (id: number) => within(screen.getAllByRole('row').find((r) => within(r).queryAllByRole('cell')[0]?.textContent === String(id))!).getAllByRole('cell').map((c) => c.textContent);
    const paid = MANY_PARCELS[39]!;
    const toPay = MANY_PARCELS[38]!;
    expect(cellsOf(paid.id).slice(9, 13)).toEqual([String(paid.total), String(paid.total), '0', 'Paid']);
    expect(cellsOf(toPay.id).slice(9, 13)).toEqual([String(toPay.total), '0', String(toPay.total), 'To Pay']);
  });

  it('has the top-bar links and no extra filters or export buttons', async () => {
    renderPage(<ParcelsPage />);
    await ready();
    expect(screen.getByRole('link', { name: '+ Add Trips To Vehicle' })).toHaveAttribute('href', '/tripsheets/new');
    expect(screen.getByRole('link', { name: '+ Add New Parcel' })).toHaveAttribute('href', '/parcels/new');
    expect(screen.getByRole('link', { name: '- Remove Parcel' })).toHaveAttribute('href', '/tripsheets');
    expect(screen.queryByLabelText('Payment status')).toBeNull();
    expect(screen.queryByLabelText('Parcel status')).toBeNull();
    expect(screen.queryByRole('button', { name: /export csv/i })).toBeNull();
    expect(screen.queryByRole('link', { name: /^View /i })).toBeNull();
  });

  it('has Edit, Delete and Print actions per row (print opens in a new tab)', async () => {
    renderPage(<ParcelsPage />);
    expect(await screen.findByRole('link', { name: 'Edit 40' })).toHaveAttribute('href', '/parcels/40/edit');
    const print = screen.getByRole('link', { name: 'Print 40' });
    expect(print).toHaveAttribute('href', '/parcels/40/print');
    expect(print).toHaveAttribute('target', '_blank');
    expect(screen.getByRole('button', { name: 'Delete 40' })).toBeInTheDocument();
  });

  it('deletes after confirming "Delete?" (DELETE /parcels/:id), says "Record Deleted.." and reloads the page', async () => {
    renderPage(<ParcelsPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Delete 40' }));
    const dialog = screen.getByRole('dialog', { name: 'Delete?' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'OK' }));
    await vi.waitFor(() => expect(notify.success).toHaveBeenCalledWith('Record Deleted..'));
    expect(api.calls('delete', '/parcels/40')).toHaveLength(1);
    expect(backend.rows.some((p) => p.id === 40)).toBe(false);
    await vi.waitFor(() => expect(screen.queryByRole('button', { name: 'Delete 40' })).toBeNull());
    expect(listCalls()).toHaveLength(2);
  });

  it('keeps the parcel when the confirm is cancelled', async () => {
    renderPage(<ParcelsPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Delete 40' }));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancel' }));
    expect(api.calls('delete')).toHaveLength(0);
    expect(notify.success).not.toHaveBeenCalled();
  });

  it('shows the backend message when the delete fails', async () => {
    api.fail('delete', '/parcels/40', 409, 'Parcel is on a tripsheet');
    renderPage(<ParcelsPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Delete 40' }));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'OK' }));
    await vi.waitFor(() => expect(notify.error).toHaveBeenCalledWith('Parcel is on a tripsheet'));
    api.delete('/parcels/39', { error: {} }, 500);
    await userEvent.click(screen.getByRole('button', { name: 'Delete 39' }));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'OK' }));
    await vi.waitFor(() => expect(notify.error).toHaveBeenCalledTimes(2));
    expect(notify.error).toHaveBeenLastCalledWith('Request failed (500)');
  });

  it('shows a load error with the backend message and retries', async () => {
    api.fail('get', '/parcels', 500, 'Database unavailable');
    renderPage(<ParcelsPage />);
    expect(await screen.findByText('Database unavailable')).toBeInTheDocument();
    mockParcelList(MANY_PARCELS, api);
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await vi.waitFor(() => expect(footer()).toHaveTextContent('of 30'));
    expect(screen.queryByText('Database unavailable')).toBeNull();
  });
});

describe('ParcelsPage as a manager', () => {
  const row = (id: number, mine: boolean, addedBy: string) => ({ ...MANY_PARCELS[0], id, mine, addedBy });

  it('starts with the manager\'s own parcels, offers All managers, and only lets them change their own', async () => {
    const { AuthContext } = await import('../../../src/auth/AuthContext');
    const manager = {
      status: 'authenticated' as const, isAuthenticated: true, user: { id: 11, email: 'm1@x.test', username: 'm1@x.test', role: 'manager' },
      login: async () => true, logout: async () => undefined,
    };
    api.get('/parcels', (req) => [200, {
      rows: req.params.scope === 'all' ? [row(5, true, 'm1@x.test'), row(6, false, 'm2@x.test')] : [row(5, true, 'm1@x.test')],
      total: req.params.scope === 'all' ? 2 : 1, page: 1, limit: 25,
    }]);
    render(<AuthContext.Provider value={manager}><ConfirmProvider><MemoryRouter><ParcelsPage /></MemoryRouter></ConfirmProvider></AuthContext.Provider>);

    await screen.findByRole('link', { name: 'Edit 5' });
    expect(api.calls('get', '/parcels')[0]?.params).toMatchObject({ scope: 'mine' });
    await userEvent.selectOptions(screen.getByLabelText('Show'), 'all');
    await screen.findByText('m2@x.test');
    expect(api.calls('get', '/parcels').at(-1)?.params).toMatchObject({ scope: 'all' });
    expect(screen.getByRole('link', { name: 'Print 6' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Edit 6' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Delete 6' })).toBeNull();
    expect(screen.getByRole('link', { name: 'Edit 5' })).toBeInTheDocument();
  });
});
