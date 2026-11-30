import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AttendancePage } from '../../../src/features/attendance/pages/AttendancePage';
import { AddAttendancePage } from '../../../src/features/attendance/pages/AddAttendancePage';
import { EmployeeAttendancePage } from '../../../src/features/attendance/pages/EmployeeAttendancePage';
import { notify } from '../../../src/utils/notify';
import { renderRoutes } from '../renderPage';
import { api } from '../../helpers/mockApi';
import { EMPLOYEES, mockEmployees } from '../../fixtures/hr';

vi.mock('../../../src/utils/notify', () => ({ notify: { success: vi.fn(), error: vi.fn() } }));
beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-11-21T10:00:00'));
  mockEmployees();
});
afterEach(() => vi.useRealTimers());

const routes = [
  { path: '/attendance', element: <AttendancePage /> },
  { path: '/attendance/new', element: <AddAttendancePage /> },
  { path: '/attendance/:id', element: <EmployeeAttendancePage /> },
];

/** GET /attendance/summary answering with the requested range. */
const mockSummary = (rows = [{ employeeId: 1, name: 'Ramesh Patel', present: 20, absent: 2 }, { employeeId: 4, name: 'Raju Thakor', present: 18, absent: 4 }]) =>
  api.get('/attendance/summary', (req) => [200, { ...(req.params as object), rows }]);

describe('add_attendance', () => {
  it('shows the fixed date and every employee with a Present/Absent select defaulting to Present', async () => {
    renderRoutes(routes, '/attendance/new');
    expect(await screen.findByText('Today Date is :2026-11-21')).toBeInTheDocument();
    const table = await screen.findByRole('table');
    expect(within(table).getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['Emp. No.', 'Emp Name', 'Attendence']);
    expect(within(table).getAllByRole('row')).toHaveLength(EMPLOYEES.length + 1);
    const select = within(table).getAllByRole('combobox')[0]!;
    expect(select).toHaveValue('1');
    expect(within(select).getAllByRole('option').map((o) => o.textContent)).toEqual(['Present', 'Absent']);
    expect(screen.queryByLabelText('Date')).toBeNull();
    expect(screen.getByRole('button', { name: 'Submit All Attendance' })).toBeInTheDocument();
  });

  it('posts one entry per employee (the server marks its today), alerts and goes to the view page', async () => {
    api.post('/attendance', { date: '2026-11-21', added: EMPLOYEES.length }, 201);
    mockSummary();
    renderRoutes(routes, '/attendance/new');
    const table = await screen.findByRole('table');
    fireEvent.change(within(table).getAllByRole('combobox')[1]!, { target: { value: '0' } });
    await userEvent.click(screen.getByRole('button', { name: 'Submit All Attendance' }));
    await vi.waitFor(() => expect(notify.success).toHaveBeenCalledWith('Attendence Added.'));
    expect(api.last('post', '/attendance')?.body).toEqual({
      entries: EMPLOYEES.map((e, i) => ({ employeeId: e.id, status: i === 1 ? 0 : 1 })),
    });
    expect(await screen.findByText(/Select days to get Employee Attendence/)).toBeInTheDocument();
  });

  it('alerts the legacy message when today is already added (409), then goes to the view page', async () => {
    api.fail('post', '/attendance', 409, 'Todays Attendence is already Addedd..');
    mockSummary();
    renderRoutes(routes, '/attendance/new');
    await userEvent.click(await screen.findByRole('button', { name: 'Submit All Attendance' }));
    await vi.waitFor(() => expect(notify.error).toHaveBeenCalledWith('Todays Attendence is already Addedd..'));
    expect(notify.success).not.toHaveBeenCalled();
    expect(await screen.findByText(/Select days to get Employee Attendence/)).toBeInTheDocument();
  });

  it('stays on the page with the backend message on another error', async () => {
    api.fail('post', '/attendance', 422, 'Unknown employee', [{ path: 'entries.employeeId', message: 'Employee 4 not found' }]);
    renderRoutes(routes, '/attendance/new');
    await userEvent.click(await screen.findByRole('button', { name: 'Submit All Attendance' }));
    await vi.waitFor(() => expect(notify.error).toHaveBeenCalledWith('entries.employeeId: Employee 4 not found'));
    expect(screen.getByRole('button', { name: 'Submit All Attendance' })).toBeEnabled();
  });

  it('shows the employee load error with Retry', async () => {
    api.fail('get', '/employees', 500, 'Database unavailable');
    renderRoutes(routes, '/attendance/new');
    expect(await screen.findByRole('alert')).toHaveTextContent('Database unavailable');
    mockEmployees();
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByRole('button', { name: 'Submit All Attendance' })).toBeInTheDocument();
  });
});

describe('view_attendance', () => {
  it('defaults to the first of this month .. today and has From/To/View Attendence and + Add Attendance', async () => {
    mockSummary();
    renderRoutes(routes, '/attendance');
    expect(await screen.findByText('Select days to get Employee Attendence')).toBeInTheDocument();
    expect(screen.getByLabelText('From')).toHaveValue('2026-11-01');
    expect(screen.getByLabelText('To')).toHaveValue('2026-11-21');
    expect(screen.getByRole('button', { name: 'View Attendence' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Add Attendance/ })).toHaveAttribute('href', '/attendance/new');
    expect(await screen.findByText('From:2026-11-01')).toBeInTheDocument();
    expect(screen.getByText('To:2026-11-21')).toBeInTheDocument();
    const headers = within(screen.getByRole('table')).getAllByRole('columnheader').map((h) => h.textContent);
    expect(headers).toEqual(expect.arrayContaining(['Employee No', 'Name', 'Total Days Present', 'Total Days Absent', 'Action']));
    await screen.findByText('Ramesh Patel');
    expect(api.last('get', '/attendance/summary')?.params).toEqual({ from: '2026-11-01', to: '2026-11-21' });
  });

  it('shows the server counts per employee for the chosen range and links to the employee view', async () => {
    mockSummary();
    renderRoutes(routes, '/attendance');
    fireEvent.change(await screen.findByLabelText('From'), { target: { value: '2026-10-01' } });
    fireEvent.change(screen.getByLabelText('To'), { target: { value: '2026-10-31' } });
    await userEvent.click(screen.getByRole('button', { name: 'View Attendence' }));
    await screen.findByText('From:2026-10-01');
    expect(api.last('get', '/attendance/summary')?.params).toEqual({ from: '2026-10-01', to: '2026-10-31' });
    const row = (await screen.findByText('Ramesh Patel')).closest('tr')!;
    const cells = within(row).getAllByRole('cell');
    expect(cells[0]).toHaveTextContent('1');
    expect(cells[2]).toHaveTextContent('20');
    expect(cells[3]).toHaveTextContent('2');
    expect(within(row).getByRole('link', { name: 'View' }).getAttribute('href')).toBe('/attendance/1?from=2026-10-01&to=2026-10-31');
    expect(screen.queryByLabelText(/month/i)).toBeNull();
  });

  it('shows the backend error in the table with Retry', async () => {
    api.fail('get', '/attendance/summary', 500, 'Database unavailable');
    renderRoutes(routes, '/attendance');
    expect(await screen.findByRole('alert')).toHaveTextContent('Database unavailable');
    mockSummary();
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Raju Thakor')).toBeInTheDocument();
  });
});

describe('view_emp_attendence', () => {
  it('shows header, counts for the range and the Date / Status rows', async () => {
    api.get('/attendance/employee/1', {
      employee: { id: 1, name: 'Ramesh Patel' }, from: '2026-10-01', to: '2026-10-31',
      records: [{ id: 1, employeeId: 1, date: '2026-10-01', status: 1 }, { id: 2, employeeId: 1, date: '2026-10-02', status: 0 }, { id: 3, employeeId: 1, date: '2026-10-03', status: 1 }],
      present: 2, absent: 1,
    });
    renderRoutes(routes, '/attendance/1?from=2026-10-01&to=2026-10-31');
    expect(await screen.findByText('From Date : 2026-10-01')).toBeInTheDocument();
    expect(screen.getByText('To Date : 2026-10-31')).toBeInTheDocument();
    expect(screen.getByText('Emp No: 1')).toBeInTheDocument();
    expect(await screen.findByText('Emp Name: Ramesh Patel')).toBeInTheDocument();
    expect(screen.getByText('Total Days Present: 2')).toBeInTheDocument();
    expect(screen.getByText('Total Days Absent: 1')).toBeInTheDocument();
    expect(api.last('get', '/attendance/employee/1')?.params).toEqual({ from: '2026-10-01', to: '2026-10-31' });
    const table = screen.getByRole('table');
    expect(within(table).getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['Date', 'Status']);
    expect(within(table).getAllByRole('row')).toHaveLength(3 + 1);
    expect(within(table).getAllByText('Absent')).toHaveLength(1);
  });

  it('shows the backend message for an unknown employee', async () => {
    api.fail('get', '/attendance/employee/9', 404, 'Employee not found');
    renderRoutes(routes, '/attendance/9');
    expect(await screen.findByRole('alert')).toHaveTextContent('Employee not found');
  });
});
