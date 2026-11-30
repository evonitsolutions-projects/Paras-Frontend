import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EmployeesPage } from '../../../src/features/employees/pages/EmployeesPage';
import { notify } from '../../../src/utils/notify';
import { renderPage } from '../renderPage';
import { api } from '../../helpers/mockApi';
import { EMPLOYEES, mockEmployees } from '../../fixtures/hr';

vi.mock('../../../src/utils/notify', () => ({ notify: { success: vi.fn(), error: vi.fn() } }));
let employees: ReturnType<typeof mockEmployees>;
beforeEach(() => { vi.clearAllMocks(); employees = mockEmployees(); });

describe('view_employee', () => {
  it('shows the Employee List with the PHP columns and no password', async () => {
    renderPage(<EmployeesPage />);
    expect(await screen.findByRole('heading', { level: 1, name: 'Employee List' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Add New Employee/ })).toHaveAttribute('href', '/employees/new');
    const table = screen.getByRole('table');
    expect(within(table).getAllByRole('columnheader').map((h) => h.textContent?.trim())).toEqual([
      'Sr.No', 'Name', 'Date Of Birth', 'Position', 'Department', 'Joining Date', 'Contact', 'Salary', 'PAN', 'License', 'Username', 'Action',
    ]);
    expect(screen.queryByText('Password')).toBeNull();
  });

  it('renders a row with id, full name, position, department, PAN / License download links and edit/delete', async () => {
    renderPage(<EmployeesPage />);
    const e = EMPLOYEES[0]!;
    const row = (await screen.findByText(`${e.fname} ${e.lname}`)).closest('tr')!;
    const cells = within(row).getAllByRole('cell');
    expect(cells[0]).toHaveTextContent('1');
    expect(cells[2]).toHaveTextContent(e.dob);
    expect(cells[3]).toHaveTextContent('Driver');
    expect(cells[4]).toHaveTextContent('Operations');
    expect(cells[5]).toHaveTextContent(e.joinDate);
    expect(cells[6]).toHaveTextContent(e.contactNumber);
    expect(cells[7]).toHaveTextContent(String(e.monthlySalary));
    expect(within(cells[8]!).getByRole('link', { name: 'download' }).getAttribute('href')).toMatch(/\/employees\/1\/documents\/pan$/);
    expect(within(cells[9]!).getByRole('link', { name: 'download' }).getAttribute('href')).toMatch(/\/employees\/1\/documents\/licence$/);
    const raju = within((await screen.findByText('Raju Thakor')).closest('tr')!).getAllByRole('cell');
    expect(within(raju[8]!).queryByRole('link')).toBeNull();
    expect(within(row).getByRole('link', { name: `Edit ${e.fname} ${e.lname}` })).toHaveAttribute('href', '/employees/1/edit');
    expect(within(row).getByRole('button', { name: `Delete ${e.fname} ${e.lname}` })).toBeInTheDocument();
  });

  it('has search and paging (DataTables) but no export or print tools', async () => {
    renderPage(<EmployeesPage />);
    await screen.findByRole('table');
    expect(screen.getByLabelText('Search table')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /csv|export|print/i })).toBeNull();
  });

  it('filters by joining date on the server with From / To / View Report', async () => {
    renderPage(<EmployeesPage />);
    await screen.findByText('Ramesh Patel');
    const all = EMPLOYEES;
    fireEvent.change(screen.getByLabelText('From'), { target: { value: '2019-01-01' } });
    fireEvent.change(screen.getByLabelText('To'), { target: { value: '2019-12-31' } });
    await userEvent.click(screen.getByRole('button', { name: 'View Report' }));
    const expected = all.filter((e) => e.joinDate >= '2019-01-01' && e.joinDate <= '2019-12-31');
    expect(expected.length).toBeGreaterThan(0);
    expect(expected.length).toBeLessThan(all.length);
    await vi.waitFor(() => expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(expected.length + 1));
    expect(api.last('get', '/employees')?.params).toEqual({ from: '2019-01-01', to: '2019-12-31' });
    expect(within(screen.getByRole('table')).getAllByRole('columnheader')).toHaveLength(12);
  });

  it('delete asks the PHP confirm text, deletes on the server (which cascades) and alerts Record Deleted..', async () => {
    renderPage(<EmployeesPage />);
    const e = EMPLOYEES[1]!;
    await userEvent.click(await screen.findByRole('button', { name: `Delete ${e.fname} ${e.lname}` }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('Do You Really Want To Delete This Data?')).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: /delete|yes|ok/i }));
    await vi.waitFor(() => expect(notify.success).toHaveBeenCalledWith('Record Deleted..'));
    await vi.waitFor(() => expect(screen.queryByText(`${e.fname} ${e.lname}`)).toBeNull());
    expect(api.calls('delete', '/employees/2')).toHaveLength(1);
    expect(employees.rows.some((x) => x.id === 2)).toBe(false);
  });

  it('a refused delete shows the backend message and keeps the row', async () => {
    api.fail('delete', '/employees/2', 500, 'Database unavailable');
    renderPage(<EmployeesPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Delete Suresh Yadav' }));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /delete|yes|ok/i }));
    await vi.waitFor(() => expect(notify.error).toHaveBeenCalledWith('Database unavailable'));
    expect(screen.getByText('Suresh Yadav')).toBeInTheDocument();
  });

  it('shows a loading state, then a load error with Retry', async () => {
    api.pending('/employees');
    const { unmount } = renderPage(<EmployeesPage />);
    expect(await screen.findByRole('status')).toBeInTheDocument();
    unmount();
    api.fail('get', '/employees', 500, 'Database unavailable');
    renderPage(<EmployeesPage />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Database unavailable');
    mockEmployees();
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Ramesh Patel')).toBeInTheDocument();
  });

  it('cancelling the confirm keeps the employee', async () => {
    renderPage(<EmployeesPage />);
    const e = EMPLOYEES[1]!;
    await userEvent.click(await screen.findByRole('button', { name: `Delete ${e.fname} ${e.lname}` }));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /cancel|no/i }));
    expect(screen.getByText(`${e.fname} ${e.lname}`)).toBeInTheDocument();
    expect(notify.success).not.toHaveBeenCalled();
    expect(api.calls('delete')).toHaveLength(0);
  });
});
