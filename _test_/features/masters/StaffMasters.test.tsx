import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DepartmentsPage } from '../../../src/features/departments/pages/DepartmentsPage';
import { DepartmentEditPage } from '../../../src/features/departments/pages/DepartmentEditPage';
import { PositionsPage } from '../../../src/features/positions/pages/PositionsPage';
import { PositionEditPage } from '../../../src/features/positions/pages/PositionEditPage';
import { notify } from '../../../src/utils/notify';
import { renderRoutes } from '../renderPage';
import { api } from '../../helpers/mockApi';
import { mockMasters } from '../../fixtures/masters';

vi.mock('../../../src/utils/notify', () => ({ notify: { success: vi.fn(), error: vi.fn() } }));
beforeEach(() => { mockMasters(); vi.clearAllMocks(); });

const routes = [
  { path: '/departments', element: <DepartmentsPage /> },
  { path: '/departments/:id/edit', element: <DepartmentEditPage /> },
  { path: '/positions', element: <PositionsPage /> },
  { path: '/positions/:id/edit', element: <PositionEditPage /> },
];

describe('DepartmentsPage (view_department)', () => {
  it('shows Add Department with the Department Form and the list', async () => {
    renderRoutes(routes, '/departments');
    expect(await screen.findByRole('heading', { level: 1, name: 'Add Department' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Department Form' })).toBeInTheDocument();
    const field = screen.getByLabelText(/^Department Name/);
    expect(field.tagName).toBe('TEXTAREA');
    expect(field).toBeRequired();
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Clear' })).toBeInTheDocument();
    const table = screen.getByRole('table');
    expect(within(table).getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['Sr.No.', 'Department', 'Action']);
    const row = (await within(table).findByText('Workshop')).closest('tr')!;
    expect(within(row).getByText('3')).toBeInTheDocument();
    expect(within(row).getByRole('link', { name: 'Edit Workshop' })).toHaveAttribute('href', '/departments/3/edit');
    expect(screen.queryByLabelText('Search table')).toBeNull();
  });

  it('adds a department and alerts', async () => {
    renderRoutes(routes, '/departments');
    await screen.findByText('Workshop');
    await userEvent.type(screen.getByLabelText(/^Department Name/), 'Security');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await vi.waitFor(() => expect(notify.success).toHaveBeenCalledWith('Department Added Successfully.'));
    expect(await screen.findByText('Security')).toBeInTheDocument();
    expect(screen.getByLabelText(/^Department Name/)).toHaveValue('');
  });

  it('Clear resets the form', async () => {
    renderRoutes(routes, '/departments');
    await screen.findByText('Workshop');
    await userEvent.type(screen.getByLabelText(/^Department Name/), 'Security');
    await userEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.getByLabelText(/^Department Name/)).toHaveValue('');
  });

  it('a department in use cannot be deleted: shows the backend 409 message', async () => {
    api.fail('delete', '/departments/1', 409, 'Department is in use by employees');
    renderRoutes(routes, '/departments');
    await userEvent.click(await screen.findByRole('button', { name: 'Delete Operations' }));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Yes. Delete Data' }));
    await vi.waitFor(() => expect(notify.error).toHaveBeenCalledWith('Department is in use by employees'));
    expect(screen.getByText('Operations')).toBeInTheDocument();
  });

  it('deletes through the legacy modal', async () => {
    renderRoutes(routes, '/departments');
    await userEvent.click(await screen.findByRole('button', { name: 'Delete Operations' }));
    const dialog = screen.getByRole('dialog', { name: "Delete Department Detail's" });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Yes. Delete Data' }));
    await vi.waitFor(() => expect(screen.queryByText('Operations')).toBeNull());
  });

  it('rename page updates the department and returns to the list', async () => {
    renderRoutes(routes, '/departments/3/edit');
    expect(await screen.findByRole('heading', { level: 1, name: 'Update Department' })).toBeInTheDocument();
    const field = screen.getByLabelText(/^Department Name/);
    expect(field).toHaveValue('Workshop');
    await userEvent.clear(field);
    await userEvent.type(field, 'Garage');
    await userEvent.click(screen.getByRole('button', { name: 'Update' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Add Department' })).toBeInTheDocument();
    expect(await screen.findByText('Garage')).toBeInTheDocument();
    expect(api.last('put', '/departments/3')?.body).toEqual({ name: 'Garage' });
  });

  it('rename page shows not found for an unknown department', async () => {
    renderRoutes(routes, '/departments/99/edit');
    expect(await screen.findByText(/department not found/i)).toBeInTheDocument();
  });
});

describe('PositionsPage (view_position)', () => {
  it('shows Add Position with the Position Form and list', async () => {
    renderRoutes(routes, '/positions');
    expect(await screen.findByRole('heading', { level: 1, name: 'Add Position' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Position Form' })).toBeInTheDocument();
    const name = screen.getByLabelText(/^Position Name/);
    expect(name).toHaveAttribute('placeholder', 'Ex. Driver,Manager etc');
    expect(name).toBeRequired();
    const pay = screen.getByLabelText(/^Per Day Salary/);
    expect(pay).toHaveAttribute('placeholder', 'Ex.500');
    expect(pay).toHaveAttribute('type', 'text');
    expect(pay).toBeRequired();
    expect(screen.queryByLabelText(/department/i)).toBeNull();
    const table = screen.getByRole('table');
    expect(within(table).getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['Sr.No.', 'Position', 'Per Day Salary', 'Action']);
    const row = (await within(table).findByText('Mechanic')).closest('tr')!;
    expect(within(row).getByText('750')).toBeInTheDocument();
    expect(within(row).getByRole('link', { name: 'Edit Mechanic' })).toHaveAttribute('href', '/positions/6/edit');
  });

  it('adds a position, alerts and clears', async () => {
    renderRoutes(routes, '/positions');
    await screen.findByText('Mechanic');
    await userEvent.type(screen.getByLabelText(/^Position Name/), 'Electrician');
    await userEvent.type(screen.getByLabelText(/^Per Day Salary/), '640');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await vi.waitFor(() => expect(notify.success).toHaveBeenCalledWith('Data Added'));
    const row = (await screen.findByText('Electrician')).closest('tr')!;
    expect(within(row).getByText('640')).toBeInTheDocument();
    expect(screen.getByLabelText(/^Position Name/)).toHaveValue('');
    expect(api.last('post', '/positions')?.body).toEqual({ name: 'Electrician', perDaySalary: 640 });
  });

  it('rejects a non-numeric salary', async () => {
    renderRoutes(routes, '/positions');
    await screen.findByText('Mechanic');
    await userEvent.type(screen.getByLabelText(/^Position Name/), 'Electrician');
    await userEvent.type(screen.getByLabelText(/^Per Day Salary/), 'abc');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(notify.success).not.toHaveBeenCalled();
    expect(api.calls('post')).toHaveLength(0);
  });

  it('deletes through the modal', async () => {
    renderRoutes(routes, '/positions');
    await userEvent.click(await screen.findByRole('button', { name: 'Delete Hamal' }));
    const dialog = screen.getByRole('dialog', { name: 'Delete Position' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Yes. Delete Data' }));
    await vi.waitFor(() => expect(screen.queryByText('Hamal')).toBeNull());
  });

  it('update page prefills both fields, saves and returns to the list', async () => {
    renderRoutes(routes, '/positions/6/edit');
    expect(await screen.findByRole('heading', { level: 1, name: 'Update Position' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Position Form' })).toBeInTheDocument();
    expect(screen.getByLabelText(/^Position Name/)).toHaveValue('Mechanic');
    const pay = screen.getByLabelText(/^Per Day Salary/);
    expect(pay).toHaveValue('750');
    await userEvent.clear(pay);
    await userEvent.type(pay, '800');
    await userEvent.click(screen.getByRole('button', { name: 'Update' }));
    await vi.waitFor(() => expect(notify.success).toHaveBeenCalledWith('Position Updated Successfully..'));
    expect(await screen.findByRole('heading', { level: 1, name: 'Add Position' })).toBeInTheDocument();
    const row = (await screen.findByText('Mechanic')).closest('tr')!;
    expect(within(row).getByText('800')).toBeInTheDocument();
  });
});
