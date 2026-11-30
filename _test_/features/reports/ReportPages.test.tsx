import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DaybookPage } from '../../../src/features/reports/pages/DaybookPage';
import { DaybookViewPage } from '../../../src/features/reports/pages/DaybookViewPage';
import { TripsheetReportPage } from '../../../src/features/reports/pages/TripsheetReportPage';
import { TripsheetDetailPage } from '../../../src/features/reports/pages/TripsheetDetailPage';
import { IndividualReportPage } from '../../../src/features/reports/pages/IndividualReportPage';
import { DestinationReportPage } from '../../../src/features/reports/pages/DestinationReportPage';
import { CrossReportPage } from '../../../src/features/reports/pages/CrossReportPage';
import { reportsApi } from '../../../src/api/reports';
import { notify } from '../../../src/utils/notify';
import { renderPage, renderRoutes } from '../renderPage';
import { api } from '../../helpers/mockApi';
import { mockMasters } from '../../fixtures/masters';
import { PARCELS, TODAY, trip } from '../../fixtures/parcels';

vi.mock('../../../src/utils/notify', () => ({ notify: { success: vi.fn(), error: vi.fn() } }));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 10, 21, 12));
  vi.clearAllMocks();
});
afterEach(() => vi.useRealTimers());

const heads = (t: HTMLElement) => within(t).getAllByRole('columnheader').map((h) => h.textContent?.trim());
const set = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const [A, B] = [PARCELS[0]!, PARCELS[1]!]; // A: To Pay 560 (cross 30), B: Paid 910 (cross 0)
const line = (p: typeof A, id: number) => ({ trip: trip({ id, parcelId: p.id }), parcel: p, paid: p.statusOfAmount === 1 ? 0 : p.total, toPay: p.statusOfAmount === 1 ? p.total : 0, status: p.statusOfAmount === 1 ? 'To Pay' : 'Paid' });

describe('Day Book summary (day_book_report)', () => {
  it('shows the backend totals for today..today with View / Print links carrying the range', async () => {
    api.get('/reports/daybook', (req) => [200, { ...(req.params as object), totalParcels: 205, totalPackages: 484, totalAmount: 34161 }]);
    renderPage(<DaybookPage />);
    expect(screen.getByLabelText('From')).toHaveValue(TODAY);
    expect(screen.getByLabelText('To')).toHaveValue(TODAY);
    expect(screen.getByRole('button', { name: 'View Report' })).toBeInTheDocument();
    const table = screen.getByRole('table');
    expect(heads(table)).toEqual(['Parcel Report', 'From: 2026-11-21', 'To: 2026-11-21', 'Total Parcels', 'Total Packages', 'Total Amount', 'Action']);
    const row = within(table).getAllByRole('row').at(-1)!;
    await waitFor(() => expect(within(row).getAllByRole('cell')[0]).toHaveTextContent('205'));
    expect(api.last('get', '/reports/daybook')?.params).toEqual({ from: TODAY, to: TODAY });
    expect(within(row).getAllByRole('cell')[1]).toHaveTextContent('484');
    expect(within(row).getAllByRole('cell')[2]).toHaveTextContent('34161');
    expect(screen.getByRole('link', { name: 'View' })).toHaveAttribute('href', `/reports/daybook/view?from=${TODAY}&to=${TODAY}`);
    const print = screen.getByRole('link', { name: 'Print' });
    expect(print).toHaveAttribute('href', `/reports/daybook/print?from=${TODAY}&to=${TODAY}`);
    expect(print).toHaveAttribute('target', '_blank');
  });

  it('View Report applies the chosen range and asks the backend again', async () => {
    api.get('/reports/daybook', { from: TODAY, to: TODAY, totalParcels: 1, totalPackages: 1, totalAmount: 1 });
    renderPage(<DaybookPage />);
    set('From', '2026-01-01');
    await userEvent.click(screen.getByRole('button', { name: 'View Report' }));
    expect(screen.getByRole('link', { name: 'View' })).toHaveAttribute('href', `/reports/daybook/view?from=2026-01-01&to=${TODAY}`);
    await waitFor(() => expect(api.last('get', '/reports/daybook')?.params).toEqual({ from: '2026-01-01', to: TODAY }));
  });

  it('shows the backend message when the report fails', async () => {
    api.fail('get', '/reports/daybook', 422, 'Validation failed', [{ path: 'query.from', message: 'From date must not be after to date' }]);
    renderPage(<DaybookPage />);
    expect(await screen.findByText('from: From date must not be after to date')).toBeInTheDocument();
  });
});

describe('Day Book drill-down (view_all_parcel_report + print)', () => {
  const detail = { from: TODAY, to: TODAY, totals: { count: 2, packages: 14, amount: 1470 }, rows: [B, A] };

  it('lists the range with the 10 PHP columns and the backend totals in the header rows', async () => {
    api.get('/reports/daybook/parcels', detail);
    renderPage(<DaybookViewPage />, `/reports/daybook/view?from=${TODAY}&to=${TODAY}`);
    expect(await screen.findByText('Total Parcels: 2')).toBeInTheDocument();
    expect(api.last('get', '/reports/daybook/parcels')?.params).toEqual({ from: TODAY, to: TODAY });
    expect(screen.getByText('Total Amount: 1470')).toBeInTheDocument();
    expect(screen.getByText(`From : ${TODAY}`)).toBeInTheDocument();
    expect(heads(screen.getByRole('table')).slice(-10)).toEqual(['Parcel Id', 'Parcel Date', 'Material', 'No Of Pkgs', 'Weight', 'Consigner', 'Consignee', 'From Address', 'To Address', 'Total Amt']);
    expect(screen.getAllByRole('row')).toHaveLength(5 + 2);
    expect(screen.queryByText('PARAS ROADLINES')).toBeNull();
  });

  it('the print variant shows the letterhead and prints once the data is there', async () => {
    api.get('/reports/daybook/parcels', detail);
    const print = vi.spyOn(window, 'print');
    renderPage(<DaybookViewPage print />, `/reports/daybook/print?from=${TODAY}&to=${TODAY}`);
    expect(await screen.findByText('GSTIN: 29DLJPP1094Q1Z4')).toBeInTheDocument();
    expect(screen.getByText('PARAS ROADLINES')).toBeInTheDocument();
    await waitFor(() => expect(print).toHaveBeenCalledTimes(1));
    print.mockRestore();
  });

  it('shows a loading state, and the backend message without printing on failure', async () => {
    api.pending('/reports/daybook/parcels');
    const { unmount } = renderPage(<DaybookViewPage />, `/reports/daybook/view?from=${TODAY}&to=${TODAY}`);
    expect(screen.getByRole('status', { name: 'Loading report' })).toBeInTheDocument();
    unmount();
    api.fail('get', '/reports/daybook/parcels', 500, 'Database unavailable');
    const print = vi.spyOn(window, 'print');
    renderPage(<DaybookViewPage print />, `/reports/daybook/print?from=${TODAY}&to=${TODAY}`);
    expect(await screen.findByText('Database unavailable')).toBeInTheDocument();
    expect(print).not.toHaveBeenCalled();
    print.mockRestore();
  });
});

describe('Tripsheets report (tripsheet_report)', () => {
  it('lists one row per vehicle with parcel count, amount and latest date; View/Print carry vehicle and range', async () => {
    api.get('/reports/tripsheets', { from: TODAY, to: TODAY, rows: [{ vehicleId: 1, vehicleNo: 'MH12AB1234', totalParcels: 2, totalAmount: 1470, date: TODAY }] });
    renderPage(<TripsheetReportPage />);
    const view = await screen.findByRole('link', { name: 'View MH12AB1234' });
    expect(api.last('get', '/reports/tripsheets')?.params).toEqual({ from: TODAY, to: TODAY });
    expect(heads(screen.getByRole('table'))).toEqual(['Tripsheet Report', 'From: 2026-11-21', 'To: 2026-11-21', 'Vehicle No.', 'Total Parcels', 'Total Amount', 'Date', 'Action']);
    const cells = within(view.closest('tr')!).getAllByRole('cell');
    expect(cells[0]).toHaveTextContent('MH12AB1234');
    expect(cells[1]).toHaveTextContent('2');
    expect(cells[2]).toHaveTextContent('1470');
    expect(cells[3]).toHaveTextContent(TODAY);
    expect(view).toHaveAttribute('href', `/reports/tripsheets/1?from=${TODAY}&to=${TODAY}`);
    const print = screen.getByRole('link', { name: 'Print MH12AB1234' });
    expect(print).toHaveAttribute('href', `/reports/tripsheets/1/print?from=${TODAY}&to=${TODAY}`);
    expect(print).toHaveAttribute('target', '_blank');
  });

  it('says No data available in table for an empty range', async () => {
    api.get('/reports/tripsheets', { from: TODAY, to: TODAY, rows: [] });
    renderPage(<TripsheetReportPage />);
    expect(await screen.findByText('No data available in table')).toBeInTheDocument();
  });
});

describe('Tripsheet detail (view_all_tripsheet_report1 + print1)', () => {
  const DETAIL = {
    from: TODAY, to: TODAY,
    header: { vehicleNo: 'MH12AB1234', owner: 'Ravi Patil', driver: 'Rav', hamali1: 'Ha', hamali2: 'Hb', diesel: 10, toll: 5, hamaliCharge: 20 },
    lines: [line(A, 1), line(B, 2)],
    crossTotal: 30, toPayTotal: 560, paidTotal: 910, total: 1470, hamaliDiesel: 30, crossToll: 35, mainTotal: 1470 - (30 + 30 + 5),
  };
  const mount = (print: boolean, id = 1) => renderRoutes(
    [{ path: '/reports/tripsheets/:vehicleId', element: <TripsheetDetailPage print={print} /> }],
    `/reports/tripsheets/${id}?from=${TODAY}&to=${TODAY}`,
  );

  it('screen: header block, 11 columns incl. Edit, Paid / To Pay by status, cross Amount footer', async () => {
    api.get('/reports/tripsheets/1', DETAIL);
    mount(false);
    expect(await screen.findByText('Vehicle No:- MH12AB1234')).toBeInTheDocument();
    expect(api.last('get', '/reports/tripsheets/1')?.params).toEqual({ from: TODAY, to: TODAY });
    expect(screen.getByText('Owner:- Ravi Patil')).toBeInTheDocument();
    expect(screen.getByText('Driver:- Rav')).toBeInTheDocument();
    expect(screen.getByText('Hamali1:- Ha')).toBeInTheDocument();
    expect(heads(screen.getByRole('table')).slice(-11)).toEqual(['LR No', 'Items', 'Particular', 'Consignor', 'Consignee', 'To Address', 'Cross Amount', 'Paid', 'To Pay', 'status', 'Edit']);
    const a = within(screen.getByRole('link', { name: `Edit ${A.id}` }).closest('tr')!).getAllByRole('cell');
    expect(a[7]).toHaveTextContent('0');
    expect(a[8]).toHaveTextContent('560');
    expect(a[9]).toHaveTextContent('To Pay');
    const b = within(screen.getByRole('link', { name: `Edit ${B.id}` }).closest('tr')!).getAllByRole('cell');
    expect(b[7]).toHaveTextContent('910');
    expect(b[9]).toHaveTextContent('Paid');
    expect(screen.getByText('The Goods Loaded Before me Good And Sound Condition.')).toBeInTheDocument();
    expect(screen.getByText('cross Amount', { selector: 'td' })).toBeInTheDocument();
    expect(screen.getByText('Total: 1470')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: `Edit ${A.id}` })).toHaveAttribute('href', `/parcels/${A.id}/edit`);
  });

  it('print: letterhead, no Edit, summary block values from the backend and auto print', async () => {
    api.get('/reports/tripsheets/1', DETAIL);
    const print = vi.spyOn(window, 'print');
    mount(true);
    expect(await screen.findByText('Parcel Service')).toBeInTheDocument();
    expect(heads(screen.getByRole('table')).slice(-10)).toEqual(['LR No', 'Items', 'Particular', 'Consignor', 'Consignee', 'To Address', 'Cross Amount', 'Paid', 'To Pay', 'status']);
    expect(screen.queryByRole('columnheader', { name: 'Edit' })).toBeNull();
    const val = (label: string) => screen.getByText(label, { selector: 'dt' }).nextElementSibling!;
    expect(val('Paid + To Pay:-')).toHaveTextContent('1470');
    expect(val('To Pay:-')).toHaveTextContent('560');
    expect(val('Paid:-')).toHaveTextContent('910');
    expect(val('Hamali:-')).toHaveTextContent('20');
    expect(val('Diesel Charge:-')).toHaveTextContent('10');
    expect(val('Hamali + Diesel:-')).toHaveTextContent('30');
    expect(val('Cross charge:-')).toHaveTextContent('30');
    expect(val('Toll tax:-')).toHaveTextContent('5');
    expect(val('cross + Toll:-')).toHaveTextContent('35');
    expect(val('Main Total:-')).toHaveTextContent(String(1470 - 65));
    expect(screen.getByText('PARAS SIGNATURE')).toBeInTheDocument();
    await waitFor(() => expect(print).toHaveBeenCalled());
    print.mockRestore();
  });

  it('shows Vehicle not found for a 404', async () => {
    api.fail('get', '/reports/tripsheets/99', 404, 'Vehicle not found');
    mount(false, 99);
    expect(await screen.findByText('Vehicle not found')).toBeInTheDocument();
  });
});

describe('Individual Parcel Report', () => {
  const REPORT = { name: 'Kumar Electricals', from: TODAY, to: TODAY, rows: [A, B], totals: { parcels: 2, packages: 14, amount: 1470, paid: 910, toPay: 560 } };

  it('shows nothing until Search; exact consignor name + dates; paid / to pay columns and 6 totals rows', async () => {
    api.get('/reports/individual', REPORT);
    api.get('/parcels', { rows: [A], total: 1, page: 1, limit: 100 });
    renderPage(<IndividualReportPage />);
    expect(screen.getByLabelText('Start')).toHaveValue(TODAY);
    expect(screen.getByLabelText('End')).toHaveValue(TODAY);
    expect(screen.getByRole('button', { name: 'PDF' })).toBeInTheDocument();
    expect(screen.queryByRole('table')).toBeNull();
    await userEvent.type(screen.getByPlaceholderText('Search By Name'), 'Kumar Electricals');
    await userEvent.click(screen.getByRole('button', { name: 'Search' }));
    expect(heads(await screen.findByRole('table')).slice(0, 10)).toEqual(['C.ID', 'Invoice No', 'Cust.Name', 'Consignee Name', 'To Address', 'Date', 'No.Pkgs', 'Total Amount(Rs.)', 'Amount Paid(Rs.)', 'Amount To Pay(Rs.)']);
    expect(api.last('get', '/reports/individual')?.params).toEqual({ name: 'Kumar Electricals', from: TODAY, to: TODAY });
    expect(screen.getByText('Total Parcels: 2')).toBeInTheDocument();
    expect(screen.getByText('Total Amount: Rs. 1470')).toBeInTheDocument();
    expect(screen.getByText(`From : ${TODAY}`)).toBeInTheDocument();
    expect(screen.getByText('Total Pkgs: 14')).toBeInTheDocument();
    expect(screen.getByText('Total Amount Paid: Rs. 910')).toBeInTheDocument();
    expect(screen.getByText('Total Amount To Pay: Rs. 560')).toBeInTheDocument();
    const [ra, rb] = within(screen.getByRole('table')).getAllByRole('row').slice(1, 3).map((r) => within(r).getAllByRole('cell'));
    expect(ra![8]).toHaveTextContent('-');
    expect(ra![9]).toHaveTextContent('560');
    expect(rb![8]).toHaveTextContent('910');
    expect(rb![9]).toHaveTextContent('-');
  });

  it('suggests consignor names starting with the typed text (from the paged parcel search)', async () => {
    api.get('/parcels', { rows: [A, { ...B, consignorName: 'Kumar Brothers' }, { ...B, id: 9, consignorName: 'Akumar Traders' }], total: 3, page: 1, limit: 100 });
    renderPage(<IndividualReportPage />);
    const input = screen.getByPlaceholderText('Search By Name');
    await userEvent.type(input, 'kum');
    const values = () => Array.from(document.getElementById(input.getAttribute('list')!)!.querySelectorAll('option')).map((o) => o.getAttribute('value'));
    await waitFor(() => expect(values()).toEqual(['Kumar Electricals', 'Kumar Brothers']));
    expect(api.last('get', '/parcels')?.params).toEqual({ search: 'kum', limit: 100 });
  });

  it('alerts "No record" when nothing matches and PDF prints', async () => {
    api.get('/reports/individual', { ...REPORT, rows: [], totals: { parcels: 0, packages: 0, amount: 0, paid: 0, toPay: 0 } });
    api.get('/parcels', { rows: [], total: 0, page: 1, limit: 100 });
    const print = vi.spyOn(window, 'print');
    renderPage(<IndividualReportPage />);
    await userEvent.type(screen.getByPlaceholderText('Search By Name'), 'Nobody');
    await userEvent.click(screen.getByRole('button', { name: 'Search' }));
    await waitFor(() => expect(notify.error).toHaveBeenCalledWith('No record'));
    expect(screen.queryByRole('table')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'PDF' }));
    expect(print).toHaveBeenCalled();
    print.mockRestore();
  });

  it('shows the backend message when the report fails', async () => {
    api.fail('get', '/reports/individual', 500, 'Database unavailable');
    api.get('/parcels', { rows: [], total: 0, page: 1, limit: 100 });
    renderPage(<IndividualReportPage />);
    await userEvent.type(screen.getByPlaceholderText('Search By Name'), 'Kumar');
    await userEvent.click(screen.getByRole('button', { name: 'Search' }));
    await waitFor(() => expect(notify.error).toHaveBeenCalledWith('Database unavailable'));
  });
});

describe('cross Report', () => {
  it('8 columns, the backend cross total, Excel downloads the backend cross report.xls', async () => {
    api.get('/reports/cross', { name: 'Kumar Electricals', from: TODAY, to: TODAY, rows: [A, B], total: 30 });
    api.get('/parcels', { rows: [], total: 0, page: 1, limit: 100 });
    const exportSpy = vi.spyOn(reportsApi, 'crossExport').mockResolvedValue();
    renderPage(<CrossReportPage />);
    expect(screen.getByRole('button', { name: 'Excel' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'PDF' })).toBeInTheDocument();
    await userEvent.type(screen.getByPlaceholderText('Search By Name'), 'Kumar Electricals');
    await userEvent.click(screen.getByRole('button', { name: 'Search' }));
    expect(heads(await screen.findByRole('table')).slice(0, 8)).toEqual(['C.ID', 'Invoice No', 'Parcel Date', 'Cust.Name', 'From', 'Consignee.Name', 'TO', 'cross Amount']);
    expect(screen.getByText('Total Amount: Rs. 30')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Excel' }));
    expect(exportSpy).toHaveBeenCalledWith('Kumar Electricals', TODAY, TODAY);
    exportSpy.mockRestore();
  });

  it('Excel calls GET /reports/cross/export with the searched name and range', async () => {
    api.get('/reports/cross', { name: 'Kumar Electricals', from: TODAY, to: TODAY, rows: [A], total: 30 });
    api.get('/parcels', { rows: [], total: 0, page: 1, limit: 100 });
    api.mock.onGet('/reports/cross/export').reply(200, new Blob(['<table></table>']));
    Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:x'), revokeObjectURL: vi.fn() });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    renderPage(<CrossReportPage />);
    await userEvent.type(screen.getByPlaceholderText('Search By Name'), 'Kumar Electricals');
    await userEvent.click(screen.getByRole('button', { name: 'Search' }));
    await screen.findByRole('table');
    await userEvent.click(screen.getByRole('button', { name: 'Excel' }));
    await waitFor(() => expect(click).toHaveBeenCalled());
    expect(api.last('get', '/reports/cross/export')?.params).toEqual({ name: 'Kumar Electricals', from: TODAY, to: TODAY });
    click.mockRestore();
  });
});

describe('Destination reports', () => {
  const chooseCity = async (city: string) => {
    await waitFor(() => expect(within(screen.getByLabelText('Destination')).getAllByRole('option').length).toBeGreaterThan(0));
    await userEvent.selectOptions(screen.getByLabelText('Destination'), city);
    await userEvent.click(screen.getByRole('button', { name: 'View Report' }));
  };
  const placesOf = (url: string) => (api.last('get', url)!.params as unknown as URLSearchParams).getAll('places');

  it('Destination Report: multi-select of cities, tripsheet columns from the backend lines, no totals', async () => {
    mockMasters();
    api.get('/reports/destination', { from: TODAY, to: TODAY, places: ['Pune'], lines: [line(A, 1)] });
    renderPage(<DestinationReportPage />);
    expect(screen.getByLabelText('Destination')).toBeRequired();
    expect(screen.getByLabelText('Destination')).toHaveAttribute('multiple');
    expect(screen.getByRole('button', { name: 'PDF' })).toBeInTheDocument();
    expect(screen.queryByRole('table')).toBeNull();
    await chooseCity('Pune');
    const table = await screen.findByRole('table');
    expect(placesOf('/reports/destination')).toEqual(['Pune']);
    expect(String(api.last('get', '/reports/destination')!.params)).toBe(`from=${TODAY}&to=${TODAY}&places=Pune`);
    expect(heads(table).slice(-10)).toEqual(['LR No', 'Items', 'Particular', 'Consignor', 'Consignee', 'To Address', 'Cross Amount', 'Paid', 'To Pay', 'status']);
    expect(within(table).getByText('-Pune')).toBeInTheDocument();
    expect(within(table).getByText(String(A.id), { selector: 'td' })).toBeInTheDocument();
    expect(table.querySelector('tfoot')).toBeNull();
  });

  it('sends several places in the order chosen', async () => {
    mockMasters();
    api.get('/reports/destination', { from: TODAY, to: TODAY, places: [], lines: [] });
    renderPage(<DestinationReportPage />);
    await waitFor(() => expect(within(screen.getByLabelText('Destination')).getAllByRole('option').length).toBe(2));
    await userEvent.selectOptions(screen.getByLabelText('Destination'), ['Surat', 'Pune']);
    await userEvent.click(screen.getByRole('button', { name: 'View Report' }));
    await waitFor(() => expect(placesOf('/reports/destination')).toEqual(['Surat', 'Pune']));
  });

  it('New Destination Report: by parcel date, Act-Amt column and the backend totals footer', async () => {
    mockMasters();
    api.get('/reports/new-destination', {
      from: TODAY, to: TODAY, places: ['Pune'],
      rows: [{ parcel: A, actAmt: 520, paid: 0, toPay: 560, status: 'To Pay' }],
      totals: { cross: 30, act: 520, paid: 0, toPay: 560 },
    });
    renderPage(<DestinationReportPage variant="new" />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('New Destination Report');
    await chooseCity('Pune');
    const table = await screen.findByRole('table');
    expect(placesOf('/reports/new-destination')).toEqual(['Pune']);
    expect(heads(table).slice(-11)).toEqual(['LR No', 'Items', 'Particular', 'Consignor', 'Consignee', 'To Address', 'Cross Amount', 'Act-Amt', 'Paid', 'To Pay', 'status']);
    const row = within(table).getByText(String(A.id), { selector: 'td' }).closest('tr')!;
    expect(within(row).getAllByRole('cell')[7]).toHaveTextContent('520');
    const foot = within(table.querySelector('tfoot')!).getAllByRole('cell');
    expect(foot[1]).toHaveTextContent('30');
    expect(foot[2]).toHaveTextContent('520');
    expect(foot[3]).toHaveTextContent('0');
    expect(foot[4]).toHaveTextContent('560');
  });

  it('shows the backend message when the report fails', async () => {
    mockMasters();
    api.fail('get', '/reports/destination', 500, 'Database unavailable');
    renderPage(<DestinationReportPage />);
    await chooseCity('Pune');
    await waitFor(() => expect(notify.error).toHaveBeenCalledWith('Database unavailable'));
  });
});
