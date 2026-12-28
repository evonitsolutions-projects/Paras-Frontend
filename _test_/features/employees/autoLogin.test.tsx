import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EmployeeFormPage } from '../../../src/features/employees/pages/EmployeeFormPage';
import { loginRoleFor } from '../../../src/features/employees/autoLogin';
import { notify } from '../../../src/utils/notify';
import { renderRoutes } from '../renderPage';
import { api } from '../../helpers/mockApi';
import { mockMasters } from '../../fixtures/masters';
import { EMPLOYEES, mockEmployees } from '../../fixtures/hr';

vi.mock('../../../src/utils/notify', () => ({ notify: { success: vi.fn(), error: vi.fn() } }));
beforeEach(() => { vi.clearAllMocks(); mockMasters(); mockEmployees(); });

const routes = [
  { path: '/employees/new', element: <EmployeeFormPage /> },
  { path: '/employees/:id/edit', element: <EmployeeFormPage /> },
  { path: '/employees', element: <div>EMPLOYEE LIST</div> },
];
const field = (label: RegExp) => screen.getByLabelText(label) as HTMLInputElement;
const password = () => screen.queryByLabelText(/^(Login|New) Password/) as HTMLInputElement | null;
const choose = async (label: RegExp, option: string) =>
  userEvent.selectOptions(field(label), screen.getByRole('option', { name: option }));
const save = () => userEvent.click(screen.getByRole('button', { name: 'Save' }));
const saved = () => vi.waitFor(() => expect(notify.success).toHaveBeenCalled());
const putBody = () => api.last('put', '/employees/3')?.body as Record<string, unknown>;
/** Employee 3 is a Driver (position 1); give them a login. */
const withLogin = () =>
  mockEmployees(EMPLOYEES.map((e) => (e.id === 3 ? { ...e, login: { username: e.email, role: 'driver' as const } } : e)));

describe('loginRoleFor', () => {
  it('reads the role from the department, then the position', () => {
    expect(loginRoleFor('DRIVER', 'HAMAL')).toBe('driver');
    expect(loginRoleFor('VEHICLE STAFF', 'DRIVER')).toBe('driver');
    expect(loginRoleFor('Trip Sheet Assigner', 'DRIVER')).toBe('trip_assigner');
    expect(loginRoleFor('OFFICE', 'MANAGER')).toBe('manager');
    expect(loginRoleFor('DRIVER', 'Manager')).toBe('driver');
    expect(loginRoleFor('OFFICE', 'HELPER')).toBe('');
  });
});

describe('employee app login', () => {
  it('has no App Login or username field; a password box appears for drivers', async () => {
    renderRoutes(routes, '/employees/new');
    await screen.findByLabelText(/^First Name :/);
    expect(password()).toBeNull();
    await userEvent.type(field(/^Email :/), 'asha@example.com');
    await choose(/^Position/, 'Driver');
    expect(screen.queryByLabelText(/App Login/)).toBeNull();
    expect(screen.queryByLabelText(/Username/)).toBeNull();
    expect(password()).toHaveAttribute('type', 'text');
    expect(password()).toHaveValue('');
    expect(screen.getByRole('note')).toHaveTextContent('asha@example.com');
    await choose(/^Position/, 'Cleaner');
    expect(password()).toBeNull();
  });

  it('saves the email as username with the typed password', async () => {
    renderRoutes(routes, '/employees/3/edit');
    await screen.findByLabelText(/^First Name :/);
    await userEvent.type(password()!, 'drive-pass-1');
    await save();
    await saved();
    expect(putBody()).toMatchObject({ loginRole: 'driver', loginUsername: EMPLOYEES[2]!.email, loginPassword: 'drive-pass-1' });
  });

  it('asks for the email when a password is typed without one', async () => {
    renderRoutes(routes, '/employees/new');
    await screen.findByLabelText(/^First Name :/);
    await userEvent.type(field(/^First Name :/), 'Asha');
    await userEvent.type(field(/^Last Name :/), 'Shah');
    await userEvent.type(field(/^Address :/), 'Surat');
    await userEvent.type(field(/^DOB :/), '1990-04-05');
    await userEvent.type(field(/^Joining Date :/), '2026-11-01');
    await userEvent.type(field(/^Monthly Salary/), '10000');
    await choose(/^Department :/, 'Operations');
    await choose(/^Position/, 'Driver');
    await userEvent.type(password()!, 'drive-pass-1');
    await save();
    expect(await screen.findByText(/it is the login username/)).toBeInTheDocument();
    expect(api.calls('post', '/employees')).toHaveLength(0);
  });

  it('leaves an existing login alone when nothing about it changes', async () => {
    withLogin();
    renderRoutes(routes, '/employees/3/edit');
    await screen.findByLabelText(/^First Name :/);
    await save();
    await saved();
    expect(putBody()).not.toHaveProperty('loginRole');
  });

  it('moves the username with the email', async () => {
    withLogin();
    renderRoutes(routes, '/employees/3/edit');
    await screen.findByLabelText(/^First Name :/);
    await userEvent.clear(field(/^Email :/));
    await userEvent.type(field(/^Email :/), 'new@example.com');
    await save();
    await saved();
    expect(putBody()).toMatchObject({ loginRole: 'driver', loginUsername: 'new@example.com' });
    expect(putBody()).not.toHaveProperty('loginPassword');
  });

  it('removes the login, with a warning, when the employee moves out of a driver position', async () => {
    withLogin();
    renderRoutes(routes, '/employees/3/edit');
    await screen.findByLabelText(/^First Name :/);
    await choose(/^Position/, 'Cleaner');
    expect(screen.getByRole('note')).toHaveTextContent('will be removed');
    await save();
    await saved();
    expect(putBody().loginRole).toBe('');
  });
});
