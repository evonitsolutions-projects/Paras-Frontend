import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AdvancePage } from '../../../src/features/advance/pages/AdvancePage';
import { AdvanceNewPage } from '../../../src/features/advance/pages/AdvanceNewPage';
import { notify } from '../../../src/utils/notify';
import type { Advance } from '../../../src/types/hr';
import { renderRoutes } from '../renderPage';
import { api } from '../../helpers/mockApi';
import { ADVANCES, mockEmployees } from '../../fixtures/hr';

vi.mock('../../../src/utils/notify', () => ({ notify: { success: vi.fn(), error: vi.fn() } }));

/** GET /advances, POST /advances (dated "today", not returned), POST /advances/employees/:id/accept. */
function mockAdvances() {
  const state = { rows: structuredClone(ADVANCES) };
  api.get('/advances', () => [200, structuredClone(state.rows)]);
  api.post('/advances', (req) => {
    const b = req.body as { employeeId: number; amount: number; purpose: string };
    const row: Advance = { ...b, id: 99, employeeName: '', date: '2026-11-21', status: 0 };
    state.rows.push(row);
    return [201, row];
  });
  api.post(/^\/advances\/employees\/\d+\/accept$/, (req) => {
    const id = Number(req.url.split('/')[3]);
    state.rows = state.rows.map((a) => (a.employeeId === id ? { ...a, status: 1 } : a));
    return [200, { updated: 1 }];
  });
  return state;
}

let advances: ReturnType<typeof mockAdvances>;
beforeEach(() => {
  vi.clearAllMocks();
  advances = mockAdvances();
  mockEmployees();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-11-21T10:00:00'));
});
afterEach(() => vi.useRealTimers());

const routes = [
  { path: '/salary/advance', element: <AdvancePage /> },
  { path: '/salary/advance/new', element: <AdvanceNewPage /> },
];

describe('view_advance_payment_request', () => {
  it('has the heading, the Give Advance Money button and two tabs, Not Returned first', async () => {
    renderRoutes(routes, '/salary/advance');
    expect(await screen.findByRole('heading', { level: 1, name: 'Advance Payment List' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Give Advance Money' })).toHaveAttribute('href', '/salary/advance/new');
    const tabs = screen.getAllByRole('tab');
    expect(tabs.map((t) => t.textContent)).toEqual(['Not Returned Advance Payment List', 'Returned Advance Payment List']);
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
  });

  it('lists not-returned advances with Accept Advance Money', async () => {
    renderRoutes(routes, '/salary/advance');
    await screen.findByRole('tab', { name: 'Not Returned Advance Payment List' });
    expect(screen.getByText('Employee Details')).toBeInTheDocument();
    const table = screen.getByRole('table');
    expect(within(table).getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['Employee Details', 'Emp No.', 'Name', 'Adv. Amount Taken', 'Purpose', 'Date', 'Action']);
    const adv = ADVANCES.filter((a) => a.status === 0);
    const row = (await within(table).findByText(adv[0]!.purpose)).closest('tr')!;
    expect(within(table).getAllByRole('row')).toHaveLength(adv.length + 2);
    expect(within(row).getByText('Ramesh Patel')).toBeInTheDocument();
    expect(within(row).getByText(String(adv[0]!.amount))).toBeInTheDocument();
    expect(within(row).getByRole('button', { name: 'Accept Advance Money' })).toBeInTheDocument();
  });

  it('Accept Advance Money returns the advance (alert + moves to the Returned tab)', async () => {
    renderRoutes(routes, '/salary/advance');
    const first = ADVANCES.find((a) => a.status === 0)!;
    await userEvent.click((await screen.findAllByRole('button', { name: 'Accept Advance Money' }))[0]!);
    await vi.waitFor(() => expect(notify.success).toHaveBeenCalledWith('Money Returned..'));
    expect(api.calls('post', `/advances/employees/${first.employeeId}/accept`)).toHaveLength(1);
    expect(advances.rows.filter((a) => a.employeeId === first.employeeId).every((a) => a.status === 1)).toBe(true);
    await vi.waitFor(() => expect(within(screen.getByRole('table')).queryByText(first.purpose)).toBeNull());
    await userEvent.click(screen.getByRole('tab', { name: 'Returned Advance Payment List' }));
    const table = screen.getByRole('table');
    expect(within(table).getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['Employee Details', 'Emp No.', 'Name', 'Adv. Amount Taken', 'Purpose', 'Date']);
    expect(within(table).getByText(first.purpose)).toBeInTheDocument();
    expect(within(table).queryByRole('button', { name: 'Accept Advance Money' })).toBeNull();
  });

  it('shows the backend message when accepting fails', async () => {
    api.fail('post', /^\/advances\/employees\/\d+\/accept$/, 404, 'No pending advances for this employee');
    renderRoutes(routes, '/salary/advance');
    await userEvent.click((await screen.findAllByRole('button', { name: 'Accept Advance Money' }))[0]!);
    await vi.waitFor(() => expect(notify.error).toHaveBeenCalledWith('No pending advances for this employee'));
    expect(notify.success).not.toHaveBeenCalled();
  });

  it('shows the load error with Retry', async () => {
    api.fail('get', '/advances', 500, 'Database unavailable');
    renderRoutes(routes, '/salary/advance');
    expect(await screen.findByRole('alert')).toHaveTextContent('Database unavailable');
    mockAdvances();
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Family function')).toBeInTheDocument();
  });
});

describe('add_advance_pay', () => {
  it('shows Advance Payment with the three PHP fields', async () => {
    renderRoutes(routes, '/salary/advance/new');
    expect(await screen.findByRole('heading', { level: 1, name: 'Advance Payment' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'View Advance Payment List' })).toHaveAttribute('href', '/salary/advance');
    const emp = screen.getByLabelText(/^Employee No\. :/);
    expect(emp).toBeRequired();
    expect(within(emp).getByRole('option', { name: 'Select Employee No/Name' })).toBeDisabled();
    expect(await within(emp).findByRole('option', { name: '1-Ramesh Patel' })).toBeInTheDocument();
    expect(screen.getByLabelText(/^Amount/)).toHaveAttribute('type', 'number');
    expect(screen.getByLabelText(/^Amount/)).toBeRequired();
    expect(screen.getByLabelText(/^Purpose Of Taking/).tagName).toBe('TEXTAREA');
    expect(screen.getByLabelText(/^Purpose Of Taking/)).toBeRequired();
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveAttribute('type', 'button');
    expect(screen.queryByLabelText(/^Date/)).toBeNull();
    expect(screen.queryByLabelText(/^Note/)).toBeNull();
  });

  it('Save posts the advance (the server dates it today), alerts and stays on the form (cleared)', async () => {
    renderRoutes(routes, '/salary/advance/new');
    await screen.findByRole('option', { name: '3-Imran Shaikh' });
    await userEvent.selectOptions(screen.getByLabelText(/^Employee No\. :/), '3');
    await userEvent.type(screen.getByLabelText(/^Amount/), '1200');
    await userEvent.type(screen.getByLabelText(/^Purpose Of Taking/), 'Hospital');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await vi.waitFor(() => expect(notify.success).toHaveBeenCalledWith('Advance Given..'));
    expect(api.last('post', '/advances')?.body).toEqual({ employeeId: 3, amount: 1200, purpose: 'Hospital' });
    expect(advances.rows.at(-1)).toMatchObject({ employeeId: 3, amount: 1200, date: '2026-11-21', status: 0 });
    expect(screen.getByRole('heading', { level: 1, name: 'Advance Payment' })).toBeInTheDocument();
    expect(screen.getByLabelText(/^Amount/)).toHaveValue(null);
  });

  it('does not save when required fields are missing', async () => {
    renderRoutes(routes, '/salary/advance/new');
    await screen.findByRole('option', { name: '3-Imran Shaikh' });
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(notify.success).not.toHaveBeenCalled();
    expect(api.calls('post', '/advances')).toHaveLength(0);
  });

  it('keeps the form with the backend message when the save fails', async () => {
    api.fail('post', '/advances', 422, 'Validation failed', [{ path: 'body.amount', message: 'Too big' }]);
    renderRoutes(routes, '/salary/advance/new');
    await screen.findByRole('option', { name: '3-Imran Shaikh' });
    await userEvent.selectOptions(screen.getByLabelText(/^Employee No\. :/), '3');
    await userEvent.type(screen.getByLabelText(/^Amount/), '9999999');
    await userEvent.type(screen.getByLabelText(/^Purpose Of Taking/), 'Hospital');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await vi.waitFor(() => expect(notify.error).toHaveBeenCalledWith('amount: Too big'));
    expect(screen.getByLabelText(/^Amount/)).toHaveValue(9999999);
  });
});
