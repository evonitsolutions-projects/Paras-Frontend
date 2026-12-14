import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EmployeeFormPage } from '../../../src/features/employees/pages/EmployeeFormPage';
import { notify } from '../../../src/utils/notify';
import { renderRoutes } from '../renderPage';
import { api } from '../../helpers/mockApi';
import { mockMasters } from '../../fixtures/masters';
import { EMPLOYEES, formFields, mockEmployees } from '../../fixtures/hr';
import { MB, sizedFile } from '../../fixtures/files';

vi.mock('../../../src/utils/notify', () => ({ notify: { success: vi.fn(), error: vi.fn() } }));
let employees: ReturnType<typeof mockEmployees>;
beforeEach(() => { vi.clearAllMocks(); mockMasters(); employees = mockEmployees(); });

const routes = [
  { path: '/employees/new', element: <EmployeeFormPage /> },
  { path: '/employees/:id/edit', element: <EmployeeFormPage /> },
  { path: '/employees', element: <div>EMPLOYEE LIST</div> },
];

describe('add_employee', () => {
  it('shows the exact PHP labels, input types and requireds', async () => {
    renderRoutes(routes, '/employees/new');
    expect(await screen.findByRole('heading', { level: 1, name: 'Add Employee' })).toBeInTheDocument();
    const field = (label: RegExp) => screen.getByLabelText(label);
    expect(field(/^First Name :/)).toBeRequired();
    expect(field(/^Last Name :/)).toBeRequired();
    expect(field(/^Address :/)).toBeRequired();
    expect(field(/^Email :/)).toHaveAttribute('type', 'email');
    expect(field(/^Email :/)).not.toBeRequired();
    expect(field(/^DOB :/)).toHaveAttribute('type', 'date');
    // employee.dob is NOT NULL and the API rejects a blank one, so DOB is required here (the PHP left it optional).
    expect(field(/^DOB :/)).toBeRequired();
    expect(field(/^Contact Number :/)).toHaveAttribute('maxlength', '10');
    expect(field(/^Contact Number :/)).not.toBeRequired();
    expect(field(/^Joining Date :/)).toHaveAttribute('type', 'date');
    expect(field(/^Joining Date :/)).toBeRequired();
    expect(field(/^Monthly Salary/)).toHaveAttribute('type', 'number');
    expect(field(/^Monthly Salary/)).toBeRequired();
    expect(field(/^Department :/).tagName).toBe('SELECT');
    expect(field(/^Position/).tagName).toBe('SELECT');
    expect(field(/^PAN CARD :/)).toHaveAttribute('type', 'file');
    expect(field(/^License :/)).toHaveAttribute('type', 'file');
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Clear' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Select Department' })).toBeDisabled();
    expect(screen.getByRole('option', { name: 'Select Position' })).toBeInTheDocument();
  });

  it('has no extra fields (status, licence/PAN numbers, username, password, per-day salary)', async () => {
    renderRoutes(routes, '/employees/new');
    await screen.findByLabelText(/^First Name :/);
    for (const re of [/status/i, /licence number/i, /pan number/i, /username/i, /password/i, /per-day/i, /^Name/, /^Phone/]) {
      expect(screen.queryByLabelText(re)).toBeNull();
    }
  });

  it('lists every position (positions have no department)', async () => {
    renderRoutes(routes, '/employees/new');
    expect(await screen.findByRole('option', { name: 'Driver' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Accountant' })).toBeInTheDocument();
  });

  it('validates the required fields', async () => {
    renderRoutes(routes, '/employees/new');
    await screen.findByLabelText(/^First Name :/);
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findAllByRole('alert')).not.toHaveLength(0);
    expect(notify.success).not.toHaveBeenCalled();
    expect(api.calls('post', '/employees')).toHaveLength(0);
  });

  it('saves (multipart, with the chosen licence file), alerts and returns to the list', async () => {
    renderRoutes(routes, '/employees/new');
    await screen.findByLabelText(/^First Name :/);
    await userEvent.type(screen.getByLabelText(/^First Name :/), 'Asha');
    await userEvent.type(screen.getByLabelText(/^Last Name :/), 'Shah');
    await userEvent.type(screen.getByLabelText(/^Address :/), 'Surat');
    await userEvent.type(screen.getByLabelText(/^DOB :/), '1990-04-05');
    await userEvent.type(screen.getByLabelText(/^Joining Date :/), '2026-11-01');
    await userEvent.type(screen.getByLabelText(/^Monthly Salary/), '18000');
    await userEvent.selectOptions(screen.getByLabelText(/^Department :/), 'Accounts');
    await userEvent.selectOptions(screen.getByLabelText(/^Position/), 'Driver');
    await userEvent.upload(screen.getByLabelText(/^License :/), new File(['x'], 'licence.pdf', { type: 'application/pdf' }));
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await vi.waitFor(() => expect(notify.success).toHaveBeenCalledWith('Employee Added Successfull..'));
    expect(await screen.findByText('EMPLOYEE LIST')).toBeInTheDocument();
    const body = api.last('post', '/employees')!.body;
    expect(body).toBeInstanceOf(FormData);
    expect(formFields(body)).toEqual({
      fname: 'Asha', lname: 'Shah', address: 'Surat', email: '', dob: '1990-04-05', contactNumber: '', joinDate: '2026-11-01',
      monthlySalary: '18000', departmentId: '2', positionId: '1', licence: 'file:licence.pdf',
    });
    expect(employees.rows.at(-1)).toMatchObject({ fname: 'Asha', licence: 'stored-licence.pdf', pan: '' });
  });

  it('shows the backend message (and the field error) when the save is rejected, staying on the form', async () => {
    api.fail('post', '/employees', 422, 'Validation failed', [{ path: 'body.email', message: 'Invalid email' }]);
    renderRoutes(routes, '/employees/new');
    await screen.findByLabelText(/^First Name :/);
    await userEvent.type(screen.getByLabelText(/^First Name :/), 'Asha');
    await userEvent.type(screen.getByLabelText(/^Last Name :/), 'Shah');
    await userEvent.type(screen.getByLabelText(/^Address :/), 'Surat');
    await userEvent.type(screen.getByLabelText(/^DOB :/), '1990-04-05');
    await userEvent.type(screen.getByLabelText(/^Joining Date :/), '2026-11-01');
    await userEvent.type(screen.getByLabelText(/^Monthly Salary/), '18000');
    await userEvent.selectOptions(screen.getByLabelText(/^Department :/), 'Accounts');
    await userEvent.selectOptions(screen.getByLabelText(/^Position/), 'Driver');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await vi.waitFor(() => expect(notify.error).toHaveBeenCalledWith('email: Invalid email'));
    expect(await screen.findByText('Invalid email')).toBeInTheDocument();
    expect(screen.queryByText('EMPLOYEE LIST')).toBeNull();
  });

  it('shows the load error when the lists cannot be loaded', async () => {
    api.fail('get', '/departments', 500, 'Database unavailable');
    renderRoutes(routes, '/employees/new');
    expect(await screen.findByRole('alert')).toHaveTextContent('Database unavailable');
  });
});

describe('add_employee - document size (25 MB per file, as the backend MAX_UPLOAD_MB)', () => {
  const TOO_BIG = 'PAN CARD: "pan-photo.jpg" is 26.0 MB, larger than the 25 MB limit per file. Please choose a smaller file.';

  async function fillRequired() {
    await screen.findByLabelText(/^First Name :/);
    await userEvent.type(screen.getByLabelText(/^First Name :/), 'Asha');
    await userEvent.type(screen.getByLabelText(/^Last Name :/), 'Shah');
    await userEvent.type(screen.getByLabelText(/^Address :/), 'Surat');
    await userEvent.type(screen.getByLabelText(/^DOB :/), '1990-04-05');
    await userEvent.type(screen.getByLabelText(/^Joining Date :/), '2026-11-01');
    await userEvent.type(screen.getByLabelText(/^Monthly Salary/), '18000');
    await userEvent.selectOptions(screen.getByLabelText(/^Department :/), 'Accounts');
    await userEvent.selectOptions(screen.getByLabelText(/^Position/), 'Driver');
  }

  it('names the file and the limit as soon as a too-big file is chosen', async () => {
    renderRoutes(routes, '/employees/new');
    await screen.findByLabelText(/^PAN CARD :/);
    await userEvent.upload(screen.getByLabelText(/^PAN CARD :/), sizedFile('pan-photo.jpg', 26 * MB, 'image/jpeg'));
    expect(await screen.findByText(TOO_BIG)).toBeInTheDocument();
    await userEvent.upload(screen.getByLabelText(/^PAN CARD :/), sizedFile('pan.jpg', MB, 'image/jpeg'));
    expect(screen.queryByText(TOO_BIG)).toBeNull();
  });

  it('does not send a too-big file: shows the message and keeps everything typed', async () => {
    renderRoutes(routes, '/employees/new');
    await fillRequired();
    await userEvent.upload(screen.getByLabelText(/^License :/), sizedFile('licence.pdf', 12 * MB));
    await userEvent.upload(screen.getByLabelText(/^PAN CARD :/), sizedFile('pan-photo.jpg', 26 * MB, 'image/jpeg'));
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await vi.waitFor(() => expect(notify.error).toHaveBeenCalledWith(TOO_BIG));
    expect(api.calls('post', '/employees')).toHaveLength(0);
    expect(screen.getByLabelText(/^First Name :/)).toHaveValue('Asha');
    expect(screen.getByLabelText(/^Monthly Salary/)).toHaveValue(18000);
    expect(screen.queryByText('EMPLOYEE LIST')).toBeNull();
  });

  it('sends 12 MB licence and PAN files (under the limit)', async () => {
    renderRoutes(routes, '/employees/new');
    await fillRequired();
    await userEvent.upload(screen.getByLabelText(/^License :/), sizedFile('licence.pdf', 12 * MB));
    await userEvent.upload(screen.getByLabelText(/^PAN CARD :/), sizedFile('pan.pdf', 12 * MB));
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('EMPLOYEE LIST')).toBeInTheDocument();
    expect(formFields(api.last('post', '/employees')!.body)).toMatchObject({ licence: 'file:licence.pdf', pan: 'file:pan.pdf' });
  });

  it('shows the backend 413 message and keeps the form filled (with the chosen files)', async () => {
    api.fail('post', '/employees', 413, 'File is too large');
    renderRoutes(routes, '/employees/new');
    await fillRequired();
    await userEvent.upload(screen.getByLabelText(/^License :/), sizedFile('licence.pdf', 12 * MB));
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await vi.waitFor(() => expect(notify.error).toHaveBeenCalledWith('File is too large'));
    expect(screen.queryByText('EMPLOYEE LIST')).toBeNull();
    expect(screen.getByLabelText(/^First Name :/)).toHaveValue('Asha');
    expect((screen.getByLabelText(/^License :/) as HTMLInputElement).files?.[0]?.name).toBe('licence.pdf');
    api.post('/employees', (req) => [201, { ...EMPLOYEES[0], id: 99, ...formFields(req.body) }]);
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('EMPLOYEE LIST')).toBeInTheDocument();
    expect(formFields(api.last('post', '/employees')!.body)).toMatchObject({ fname: 'Asha', licence: 'file:licence.pdf' });
  });
});

describe('update_emp', () => {
  it('shows Update Employee Details, prefilled, without file inputs, with Save and Back', async () => {
    renderRoutes(routes, '/employees/3/edit');
    expect(await screen.findByRole('heading', { level: 1, name: 'Update Employee Details' })).toBeInTheDocument();
    const e = EMPLOYEES[2]!;
    await screen.findByLabelText(/^First Name :/);
    expect(screen.getByLabelText(/^First Name :/)).toHaveValue(e.fname);
    expect(screen.getByLabelText(/^Monthly Salary/)).toHaveValue(e.monthlySalary);
    expect(screen.getByLabelText(/^Department :/)).toHaveValue(String(e.departmentId));
    expect(screen.getByLabelText(/^Position/)).toHaveValue(String(e.positionId));
    expect(screen.getByLabelText(/^Email :/)).toBeRequired();
    expect(screen.getByLabelText(/^DOB :/)).toBeRequired();
    expect(screen.getByLabelText(/^Contact Number :/)).toBeRequired();
    expect(screen.queryByLabelText(/^PAN CARD :/)).toBeNull();
    expect(screen.queryByLabelText(/^License :/)).toBeNull();
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back' })).toHaveAttribute('href', '/employees');
    expect(screen.queryByRole('button', { name: 'Clear' })).toBeNull();
  });

  it('updates, alerts and returns to the list', async () => {
    renderRoutes(routes, '/employees/3/edit');
    const salary = await screen.findByLabelText(/^Monthly Salary/);
    await userEvent.clear(salary);
    await userEvent.type(salary, '31000');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await vi.waitFor(() => expect(notify.success).toHaveBeenCalledWith('Employee Details Updated Successfully.'));
    expect(await screen.findByText('EMPLOYEE LIST')).toBeInTheDocument();
    const { id, pan, licence, username, login, departmentName, positionName, ...fields } = EMPLOYEES[2]!;
    void id; void pan; void licence; void username; void login; void departmentName; void positionName;
    expect(api.last('put', '/employees/3')?.body).toEqual({ ...fields, monthlySalary: 31000 });
    expect(employees.rows.find((x) => x.id === 3)).toMatchObject({ monthlySalary: 31000, pan: 'pan-3.pdf' });
  });

  it('saves with the prefilled salary left untouched (number default) and the backend values', async () => {
    renderRoutes(routes, '/employees/3/edit');
    const email = await screen.findByLabelText(/^Email :/);
    await userEvent.clear(email);
    await userEvent.type(email, 'imran.new@example.com');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await vi.waitFor(() => expect(notify.success).toHaveBeenCalledWith('Employee Details Updated Successfully.'));
    expect(api.last('put', '/employees/3')?.body).toMatchObject({ email: 'imran.new@example.com', monthlySalary: EMPLOYEES[2]!.monthlySalary, departmentId: 1, positionId: 1 });
  });

  it('shows the backend 404 message for an unknown employee', async () => {
    renderRoutes(routes, '/employees/77/edit');
    expect(await screen.findByText('Employee not found')).toBeInTheDocument();
  });
});

describe('app login', () => {
  it('asks for username and password only when a login role is chosen, and saves them', async () => {
    renderRoutes(routes, '/employees/3/edit');
    const role = await screen.findByLabelText(/^App Login :/);
    expect(screen.queryByLabelText(/^Login Username/)).toBeNull();
    await userEvent.selectOptions(role, 'driver');
    await userEvent.type(screen.getByLabelText(/^Login Username/), 'imran.driver');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Password is required for a new login')).toBeInTheDocument();
    expect(api.calls('put', '/employees/3')).toHaveLength(0);
    await userEvent.type(screen.getByLabelText(/^Login Password/), 'drive-pass-1');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await vi.waitFor(() => expect(notify.success).toHaveBeenCalled());
    expect(api.last('put', '/employees/3')?.body).toMatchObject({ loginRole: 'driver', loginUsername: 'imran.driver', loginPassword: 'drive-pass-1' });
  });

  it('keeps the password when blank and sends an empty role to remove the login', async () => {
    mockEmployees(EMPLOYEES.map((e) => (e.id === 3 ? { ...e, login: { username: 'imran', role: 'trip_assigner' as const } } : e)));
    renderRoutes(routes, '/employees/3/edit');
    const role = await screen.findByLabelText(/^App Login :/);
    expect(screen.getByLabelText(/^Login Username/)).toHaveValue('imran');
    expect(screen.getByLabelText(/^New Password/)).not.toBeRequired();
    await userEvent.selectOptions(role, '');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await vi.waitFor(() => expect(notify.success).toHaveBeenCalled());
    const body = api.last('put', '/employees/3')?.body as Record<string, unknown>;
    expect(body.loginRole).toBe('');
    expect(body).not.toHaveProperty('loginPassword');
  });
});
