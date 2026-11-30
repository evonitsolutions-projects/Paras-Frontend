import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SalaryNewPage } from '../../../src/features/salary/pages/SalaryNewPage';
import { notify } from '../../../src/utils/notify';
import { renderRoutes } from '../renderPage';
import { api } from '../../helpers/mockApi';
import { mockEmployees } from '../../fixtures/hr';

vi.mock('../../../src/utils/notify', () => ({ notify: { success: vi.fn(), error: vi.fn() } }));
beforeEach(() => { vi.clearAllMocks(); mockEmployees(); });

const routes = [
  { path: '/salary/new', element: <SalaryNewPage /> },
  { path: '/salary/details', element: <div>SALARY DETAILS</div> },
];

// Employee 4 is a Cleaner (450 per day). December: 2 present, 1 absent, one 300 advance not returned (computed by the server).
const DECEMBER = {
  employeeId: 4, name: 'Raju Thakor', department: 'Operations', position: 'Cleaner', from: '2026-12-01', to: '2026-12-31', status: 'Not Paid',
  perDay: 450, present: 2, absent: 1, presentAmount: 900, absentAmount: 450, advance: 300, total: 150,
};

async function getSalary(employeeId: string, from: string, to: string) {
  await screen.findByRole('option', { name: /^4-/ });
  fireEvent.change(screen.getByLabelText(/^From/), { target: { value: from } });
  fireEvent.change(screen.getByLabelText(/^To/), { target: { value: to } });
  await userEvent.selectOptions(screen.getByLabelText(/^Select Employee Number\/Name/), employeeId);
  await userEvent.click(screen.getByRole('button', { name: 'Get Salary' }));
}

describe('add_salary', () => {
  it('shows the heading, the red card header and the three required fields', async () => {
    renderRoutes(routes, '/salary/new');
    expect(await screen.findByRole('heading', { level: 1, name: 'Give Salary To Employee' })).toBeInTheDocument();
    expect(screen.getByText('ENTER EMPLOYEE INFO TO CALCULATE SALARY')).toBeInTheDocument();
    expect(screen.getByLabelText(/^From/)).toBeRequired();
    expect(screen.getByLabelText(/^To/)).toBeRequired();
    const sel = screen.getByLabelText(/^Select Employee Number\/Name/);
    expect(sel).toBeRequired();
    expect(within(sel).getByRole('option', { name: 'Select Employee No/Name' })).toBeInTheDocument();
    expect(await within(sel).findByRole('option', { name: '4-Raju Thakor' })).toBeInTheDocument();
    expect(screen.queryByText('Salary Details')).toBeNull();
  });

  it('asks the server for the calculation and shows the PHP rows with the server amounts', async () => {
    api.get('/salary/calculate', DECEMBER);
    renderRoutes(routes, '/salary/new');
    await getSalary('4', '2026-12-01', '2026-12-31');
    const card = (await screen.findByRole('heading', { name: 'Salary Details' })).closest('section')!;
    expect(api.last('get', '/salary/calculate')?.params).toEqual({ employeeId: 4, from: '2026-12-01', to: '2026-12-31' });
    const text = card.textContent!;
    expect(text).toContain('From: 2026-12-01');
    expect(text).toContain('To: 2026-12-31');
    expect(text).toContain('Emp Id:4');
    expect(text).toContain('Name:Raju Thakor');
    expect(text).toContain('Department:Operations');
    expect(text).toContain('Position:Cleaner');
    expect(text).toContain('Salary StatusNot Paid');
    expect(text).toContain('Salary Per Day450');
    expect(text).toContain('Present Days:2 days * 450 Rs.900 Rs.');
    expect(text).toContain('Abasent Days:1 days * 450 Rs.-450 Rs');
    expect(text).toContain('Advance :300 Rs.-300 Rs.');
    expect(text).toContain('Total:150Rs.');
    expect(within(card).getByRole('button', { name: 'Give Salary' })).toBeInTheDocument();
  });

  it('shows a negative total as the server sends it (no floor)', async () => {
    api.get('/salary/calculate', { ...DECEMBER, present: 0, absent: 2, presentAmount: 0, absentAmount: 900, advance: 0, total: -900 });
    renderRoutes(routes, '/salary/new');
    await getSalary('4', '2026-12-01', '2026-12-31');
    const card = (await screen.findByRole('heading', { name: 'Salary Details' })).closest('section')!;
    expect(card.textContent).toContain('Advance :0 Rs.-0 Rs.');
    expect(card.textContent).toContain('Total:-900Rs.');
  });

  it('shows nothing when the employee has no attendance in the range (server 404)', async () => {
    api.fail('get', '/salary/calculate', 404, 'No attendance found for this employee in the selected range');
    renderRoutes(routes, '/salary/new');
    await getSalary('4', '2030-01-01', '2030-01-31');
    await vi.waitFor(() => expect(api.calls('get', '/salary/calculate')).toHaveLength(1));
    expect(screen.queryByRole('heading', { name: 'Salary Details' })).toBeNull();
    expect(notify.error).not.toHaveBeenCalled();
  });

  it('shows other calculation errors from the backend', async () => {
    api.fail('get', '/salary/calculate', 422, 'Validation failed', [{ path: 'query.to', message: '"to" must not be before "from"' }]);
    renderRoutes(routes, '/salary/new');
    await getSalary('4', '2026-12-31', '2026-12-01');
    await vi.waitFor(() => expect(notify.error).toHaveBeenCalledWith('to: "to" must not be before "from"'));
    expect(screen.queryByRole('heading', { name: 'Salary Details' })).toBeNull();
  });

  it('Salary Status is Paid (no Give Salary button) when the server says so', async () => {
    api.get('/salary/calculate', { ...DECEMBER, employeeId: 1, name: 'Ramesh Patel', status: 'Paid' });
    renderRoutes(routes, '/salary/new');
    await getSalary('1', '2026-10-25', '2026-11-05');
    const card = (await screen.findByRole('heading', { name: 'Salary Details' })).closest('section')!;
    expect(card.textContent).toContain('Salary StatusPaid');
    expect(within(card).queryByRole('button', { name: 'Give Salary' })).toBeNull();
  });

  it('Give Salary posts employee + period only (the server recomputes the total), alerts and goes to View Salary Details', async () => {
    api.get('/salary/calculate', DECEMBER);
    api.post('/salary', { id: 5, employeeId: 4, employeeName: 'Raju Thakor', from: '2026-12-01', to: '2026-12-31', total: 150, givenDate: '2026-11-21', status: 'Paid' }, 201);
    renderRoutes(routes, '/salary/new');
    await getSalary('4', '2026-12-01', '2026-12-31');
    await userEvent.click(await screen.findByRole('button', { name: 'Give Salary' }));
    await vi.waitFor(() => expect(notify.success).toHaveBeenCalledWith('Salary Is Given..'));
    expect(api.calls('post', '/salary')).toHaveLength(1);
    expect(api.last('post', '/salary')?.body).toEqual({ employeeId: 4, from: '2026-12-01', to: '2026-12-31' });
    expect(await screen.findByText('SALARY DETAILS')).toBeInTheDocument();
  });

  it('a refused Give Salary (already paid) shows the backend message and stays', async () => {
    api.get('/salary/calculate', DECEMBER);
    api.fail('post', '/salary', 409, 'Salary is already paid for this period');
    renderRoutes(routes, '/salary/new');
    await getSalary('4', '2026-12-01', '2026-12-31');
    await userEvent.click(await screen.findByRole('button', { name: 'Give Salary' }));
    await vi.waitFor(() => expect(notify.error).toHaveBeenCalledWith('Salary is already paid for this period'));
    expect(screen.queryByText('SALARY DETAILS')).toBeNull();
  });
});
