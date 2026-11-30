import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SmsSendPage } from '../../../src/features/sms/pages/SmsSendPage';
import { SmsSentPage } from '../../../src/features/sms/pages/SmsSentPage';
import { SmsNumbersPage } from '../../../src/features/sms/pages/SmsNumbersPage';
import { notify } from '../../../src/utils/notify';
import { renderRoutes } from '../renderPage';
import { api } from '../../helpers/mockApi';
import { GROUPS, mockMasters } from '../../fixtures/masters';
import { SENT_SMS } from '../../fixtures/hr';

vi.mock('../../../src/utils/notify', () => ({ notify: { success: vi.fn(), error: vi.fn() } }));

const PARCELS = Array.from({ length: 30 }, (_, i) => ({
  id: 100 - i, consignorName: `From ${100 - i}`, consignorPhone: '9825012345', consigneeName: `To ${100 - i}`, consigneePhone: '9898123456',
}));

/** GET /parcels paged + searched (newest first) like the backend. */
function mockParcels() {
  api.get('/parcels', (req) => {
    const { page = 1, limit = 25, search = '' } = req.params as { page?: number; limit?: number; search?: string };
    const rows = PARCELS.filter((p) => !search || p.consignorName.includes(search) || p.consigneeName.includes(search));
    return [200, { rows: rows.slice((page - 1) * limit, page * limit), total: rows.length, page, limit }];
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  mockMasters();
  mockParcels();
  api.post('/sms/send', { sent: 2, delivered: 0, failed: 0, gatewayEnabled: false }, 201);
  api.get('/sms', SENT_SMS);
});

const routes = [
  { path: '/sms/send', element: <SmsSendPage /> },
  { path: '/sms/sent', element: <SmsSentPage /> },
  { path: '/sms/sent/all', element: <SmsNumbersPage type="all" /> },
  { path: '/sms/sent/individual', element: <SmsNumbersPage type="specific" /> },
];

describe('send_message', () => {
  it('shows the PHP form: group select, Type Message textarea, Send Message', async () => {
    renderRoutes(routes, '/sms/send');
    expect(await screen.findByRole('heading', { level: 1, name: 'Send Message' })).toBeInTheDocument();
    expect(screen.getByText('SELECT GROUP TO SEND MESSAGE')).toBeInTheDocument();
    const select = screen.getByRole('combobox', { name: 'Select Group' });
    expect(select).toBeRequired();
    await within(select).findByRole('option', { name: GROUPS[0]!.name });
    expect(within(select).getAllByRole('option').map((o) => o.textContent)).toEqual([
      'Select Group ', ...GROUPS.map((g) => g.name), 'All Groups', 'Select Specific Customer',
    ]);
    expect(within(select).getAllByRole('option')[0]).toBeDisabled();
    const sms = screen.getByLabelText(/^Type Message/);
    expect(sms.tagName).toBe('TEXTAREA');
    expect(sms).toHaveAttribute('placeholder', 'Enter Message');
    expect(sms).toBeRequired();
    expect(screen.getByRole('button', { name: 'Send Message' })).toBeInTheDocument();
  });

  it('has no gateway extras: no mode radios, no counter, no single-number field', async () => {
    renderRoutes(routes, '/sms/send');
    await screen.findByRole('combobox', { name: 'Select Group' });
    expect(screen.queryByRole('radio')).toBeNull();
    expect(screen.queryByText(/characters|segment/i)).toBeNull();
    expect(screen.queryByLabelText(/phone number/i)).toBeNull();
  });

  it('shows the parcel picker only for Select Specific Customer, newest parcels first and paged on the server', async () => {
    renderRoutes(routes, '/sms/send');
    const select = await screen.findByRole('combobox', { name: 'Select Group' });
    expect(screen.queryByText('Select User To Send SMS')).toBeNull();
    expect(api.calls('get', '/parcels')).toHaveLength(0);
    await userEvent.selectOptions(select, 'Select Specific Customer');
    expect(screen.getByText('Select User To Send SMS')).toBeInTheDocument();
    const heads = screen.getAllByRole('columnheader').map((h) => h.textContent);
    expect(heads).toEqual(expect.arrayContaining(['Name', 'Phone', 'Action', 'From Name', 'From Phone', 'To Name', 'To Phone']));
    await screen.findByText('From 100');
    expect(screen.getAllByRole('checkbox')).toHaveLength(25);
    expect(api.last('get', '/parcels')?.params).toMatchObject({ page: 1, limit: 25, sort: 'id', dir: 'desc' });
    expect(screen.getByText('Showing 1-25 of 30')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Next page' }));
    expect(await screen.findByText('From 75')).toBeInTheDocument();
    expect(screen.getAllByRole('checkbox')).toHaveLength(5);
    await userEvent.selectOptions(select, 'All Groups');
    expect(screen.queryByText('Select User To Send SMS')).toBeNull();
  });

  it('searches the parcels on the server', async () => {
    renderRoutes(routes, '/sms/send');
    await userEvent.selectOptions(await screen.findByRole('combobox', { name: 'Select Group' }), 'Select Specific Customer');
    await screen.findByText('From 100');
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search parcels' }), 'From 77');
    expect(await screen.findByText('Showing 1-1 of 1')).toBeInTheDocument();
    expect(api.last('get', '/parcels')?.params).toMatchObject({ search: 'From 77', page: 1 });
  });

  it('sends to a group: posts target + message, alerts SMS Sent.. and clears the message', async () => {
    renderRoutes(routes, '/sms/send');
    const select = await screen.findByRole('combobox', { name: 'Select Group' });
    await screen.findByRole('option', { name: 'Surat Textile Parties' });
    await userEvent.selectOptions(select, 'Surat Textile Parties');
    await userEvent.type(screen.getByLabelText(/^Type Message/), 'Hello there');
    await userEvent.click(screen.getByRole('button', { name: 'Send Message' }));
    await vi.waitFor(() => expect(notify.success).toHaveBeenCalledWith('SMS Sent..'));
    expect(api.last('post', '/sms/send')?.body).toEqual({ target: 1, message: 'Hello there' });
    expect(screen.getByLabelText(/^Type Message/)).toHaveValue('');
  });

  it('sends to ticked parcels as target "specific" with their ids', async () => {
    renderRoutes(routes, '/sms/send');
    await userEvent.selectOptions(await screen.findByRole('combobox', { name: 'Select Group' }), 'Select Specific Customer');
    await screen.findByText('From 100');
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select parcel 100' }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select parcel 98' }));
    await userEvent.type(screen.getByLabelText(/^Type Message/), 'Parcel ready');
    await userEvent.click(screen.getByRole('button', { name: 'Send Message' }));
    await vi.waitFor(() => expect(notify.success).toHaveBeenCalledWith('SMS Sent..'));
    expect(api.last('post', '/sms/send')?.body).toEqual({ target: 'specific', message: 'Parcel ready', parcelIds: [100, 98] });
  });

  it('does not send "specific" with nothing ticked', async () => {
    renderRoutes(routes, '/sms/send');
    await userEvent.selectOptions(await screen.findByRole('combobox', { name: 'Select Group' }), 'Select Specific Customer');
    await userEvent.type(screen.getByLabelText(/^Type Message/), 'x');
    await userEvent.click(screen.getByRole('button', { name: 'Send Message' }));
    await vi.waitFor(() => expect(notify.error).toHaveBeenCalledWith('Select at least one customer'));
    expect(api.calls('post', '/sms/send')).toHaveLength(0);
  });

  it('shows the backend error (no alert) when a group has no customers', async () => {
    api.fail('post', '/sms/send', 422, 'No customers found to send to', [{ path: 'target', message: 'No customers found' }]);
    renderRoutes(routes, '/sms/send');
    await screen.findByRole('option', { name: 'North India Routes' });
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Select Group' }), 'North India Routes');
    await userEvent.type(screen.getByLabelText(/^Type Message/), 'x');
    await userEvent.click(screen.getByRole('button', { name: 'Send Message' }));
    await vi.waitFor(() => expect(notify.error).toHaveBeenCalledWith('target: No customers found'));
    expect(notify.success).not.toHaveBeenCalled();
    expect(screen.getByLabelText(/^Type Message/)).toHaveValue('x');
  });
});

describe('sent_message', () => {
  it('shows three tabs, All SMS first, one row per timestamp with View Numbers', async () => {
    renderRoutes(routes, '/sms/sent');
    expect(await screen.findByRole('heading', { level: 1, name: 'Sent Messages' })).toBeInTheDocument();
    const tabs = screen.getAllByRole('tab');
    expect(tabs.map((t) => t.textContent)).toEqual(['All SMS', 'Group SMS', 'Individual SMS']);
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
    const date = '2026-11-12 16:05:00';
    const table = screen.getByRole('table');
    expect(within(table).getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['Date', 'SMS', 'Action']);
    const row = (await within(table).findByText(date)).closest('tr')!;
    expect(within(table).getAllByRole('row')).toHaveLength(1 + 1);
    expect(within(row).getByRole('link', { name: 'View Numbers' })).toHaveAttribute('href', `/sms/sent/all?date=${encodeURIComponent(date)}`);
  });

  it('Group SMS tab: Date, Group Name (from the server), SMS', async () => {
    renderRoutes(routes, '/sms/sent');
    await screen.findByText('Diwali greetings');
    await userEvent.click(screen.getByRole('tab', { name: 'Group SMS' }));
    const table = screen.getByRole('table');
    expect(within(table).getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['Date', 'Group Name', 'SMS']);
    expect(within(table).getAllByText('Surat Textile Parties')).toHaveLength(1);
  });

  it('Individual SMS tab: Date, SMS, Action linking to the individual numbers page', async () => {
    renderRoutes(routes, '/sms/sent');
    await screen.findByText('Diwali greetings');
    await userEvent.click(screen.getByRole('tab', { name: 'Individual SMS' }));
    const table = screen.getByRole('table');
    expect(within(table).getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['Date', 'SMS', 'Action']);
    expect(within(table).getByRole('link', { name: 'View Numbers' })).toHaveAttribute('href', `/sms/sent/individual?date=${encodeURIComponent('2026-11-18 10:30:00')}`);
  });

  it('shows the backend error with Retry', async () => {
    api.fail('get', '/sms', 500, 'Database unavailable');
    renderRoutes(routes, '/sms/sent');
    expect(await screen.findByRole('alert')).toHaveTextContent('Database unavailable');
    api.get('/sms', SENT_SMS);
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Diwali greetings')).toBeInTheDocument();
  });
});

describe('sent_all_sms_no / sent_sms_to_individual', () => {
  it('lists From Phone / To Phone of the send (server numbers route), with a Back button', async () => {
    const date = '2026-11-12 16:05:00';
    api.get('/sms/numbers', [{ fromPhone: '', toPhone: '9825012345' }, { fromPhone: '', toPhone: '9898123456' }]);
    renderRoutes(routes, `/sms/sent/all?date=${encodeURIComponent(date)}`);
    expect(await screen.findByText(date)).toBeInTheDocument();
    const table = screen.getByRole('table');
    expect(within(table).getAllByRole('columnheader').map((h) => h.textContent)).toEqual([date, 'From Phone', 'To Phone']);
    expect(await within(table).findByText('9825012345')).toBeInTheDocument();
    expect(api.last('get', '/sms/numbers')?.params).toEqual({ type: 'all', date });
    expect(screen.getByRole('link', { name: 'Back' })).toHaveAttribute('href', '/sms/sent');
  });

  it('the individual page asks for type=specific rows', async () => {
    const date = '2026-11-18 10:30:00';
    api.get('/sms/numbers', [{ fromPhone: '9825012345', toPhone: '9898123456' }]);
    renderRoutes(routes, `/sms/sent/individual?date=${encodeURIComponent(date)}`);
    expect(await screen.findByText(date)).toBeInTheDocument();
    await waitFor(() => expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(1 + 2));
    expect(api.last('get', '/sms/numbers')?.params).toEqual({ type: 'specific', date });
  });

  it.each([['/sms/sent/all', 'All SMS Numbers'], ['/sms/sent/individual', 'Individual SMS Numbers']])(
    'opened without ?date (%s) it asks nothing of the server and shows no error',
    async (url, title) => {
      api.get('/sms/numbers', []);
      renderRoutes(routes, url);
      expect(await screen.findByRole('heading', { level: 1, name: title })).toBeInTheDocument();
      await waitFor(() => expect(screen.queryByText(/Loading numbers/)).toBeNull());
      expect(api.calls('get', '/sms/numbers')).toHaveLength(0);
      expect(screen.queryByRole('alert')).toBeNull();
      expect(notify.error).not.toHaveBeenCalled();
      expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(2);
    },
  );

  it('shows the backend error', async () => {
    api.fail('get', '/sms/numbers', 422, 'Validation failed', [{ path: 'query.date', message: 'Use YYYY-MM-DD HH:mm:ss' }]);
    renderRoutes(routes, '/sms/sent/all?date=bad');
    expect(await screen.findByRole('alert')).toHaveTextContent('date: Use YYYY-MM-DD HH:mm:ss');
  });
});
