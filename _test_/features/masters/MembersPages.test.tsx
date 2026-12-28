import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MembersPage } from '../../../src/features/customers/pages/MembersPage';
import { MemberEditPage } from '../../../src/features/customers/pages/MemberEditPage';
import { notify } from '../../../src/utils/notify';
import { renderRoutes } from '../renderPage';
import { api } from '../../helpers/mockApi';
import { mockMasters } from '../../fixtures/masters';

vi.mock('../../../src/utils/notify', () => ({ notify: { success: vi.fn(), error: vi.fn() } }));
let db: ReturnType<typeof mockMasters>;
beforeEach(() => { db = mockMasters(); vi.clearAllMocks(); });

const routes = [
  { path: '/members', element: <MembersPage /> },
  { path: '/members/:id/edit', element: <MemberEditPage /> },
];

describe('MembersPage (add_member)', () => {
  it('shows the Add Customer form with placeholder-only fields', async () => {
    renderRoutes(routes, '/members');
    expect(await screen.findByRole('heading', { level: 1, name: 'Add Customer' })).toBeInTheDocument();
    const name = screen.getByPlaceholderText('Full Name');
    expect(name).toBeRequired();
    const phone = screen.getByPlaceholderText('Phone number');
    expect(phone).not.toBeRequired();
    expect(phone).toHaveAttribute('maxlength', '10');
    expect(phone).toHaveAttribute('pattern', '[0-9]{10}');
    expect(screen.getByPlaceholderText('Phone number1')).toHaveAttribute('maxlength', '10');
    expect(screen.getByPlaceholderText('Email')).toHaveAttribute('type', 'email');
    expect(screen.getByPlaceholderText('Landmark')).toBeRequired();
    expect(screen.getByPlaceholderText('City')).not.toBeRequired();
    expect(screen.getByRole('button', { name: 'Submit' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to Parcel' })).toHaveAttribute('href', '/parcels/new');
    expect(screen.queryByPlaceholderText(/gstin|state|pin/i)).toBeNull();
  });

  it('lists CUSTOMER DETAILS with the legacy columns, ids as Sr.No. and no search or pager', async () => {
    renderRoutes(routes, '/members');
    const table = await screen.findByRole('table');
    expect(within(table).getAllByRole('columnheader').map((h) => h.textContent)).toEqual(
      ['Sr.No.', 'Full Name', 'Mobile Number', 'Mobile Number2', 'Email', 'Landmark', 'City', 'Added By', 'Last Updated', 'Action']);
    expect(screen.getByRole('heading', { name: 'CUSTOMER DETAILS' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'PDF' })).toBeInTheDocument();
    expect(within(table).getAllByRole('row')).toHaveLength(13); // header + 12
    const row = within(table).getByText('Kumar Electricals').closest('tr')!;
    expect(within(row).getByText('8')).toBeInTheDocument();
    expect(screen.queryByLabelText('Search table')).toBeNull();
    expect(screen.queryByText(/rows per page/i)).toBeNull();
  });

  it('adds a member, alerts, clears the form and lists the new row', async () => {
    renderRoutes(routes, '/members');
    await screen.findByText('Kumar Electricals');
    await userEvent.type(screen.getByPlaceholderText('Full Name'), 'Zenith Logistics');
    await userEvent.type(screen.getByPlaceholderText('Email'), 'z@example.com');
    await userEvent.type(screen.getByPlaceholderText('Landmark'), 'Ring Road');
    await userEvent.click(screen.getByRole('button', { name: 'Submit' }));
    await vi.waitFor(() => expect(notify.success).toHaveBeenCalledWith('Member Added Successfully..'));
    expect(await screen.findByText('Zenith Logistics')).toBeInTheDocument();
    expect(screen.getByText('z@example.com')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Full Name')).toHaveValue('');
    expect(api.last('post', '/members')?.body).toEqual({ name: 'Zenith Logistics', phone: '', phone1: '', email: 'z@example.com', landmark: 'Ring Road', city: '' });
    expect(db.members.rows.find((c) => c.name === 'Zenith Logistics')).toMatchObject({ phone: '', city: '', state: '', pincode: '' });
  });

  it('does not save when required fields are empty', async () => {
    renderRoutes(routes, '/members');
    await screen.findByText('Kumar Electricals');
    await userEvent.click(screen.getByRole('button', { name: 'Submit' }));
    expect(notify.success).not.toHaveBeenCalled();
    expect(api.calls('post')).toHaveLength(0);
    expect(db.members.rows).toHaveLength(12);
  });

  it('Edit links to the update page', async () => {
    renderRoutes(routes, '/members');
    expect(await screen.findByRole('link', { name: 'Edit Kumar Electricals' })).toHaveAttribute('href', '/members/8/edit');
  });

  it('delete asks the legacy modal question and deletes only on "Yes. Delete Data"', async () => {
    renderRoutes(routes, '/members');
    await userEvent.click(await screen.findByRole('button', { name: 'Delete Kumar Electricals' }));
    const dialog = screen.getByRole('dialog', { name: 'Delete Member' });
    expect(within(dialog).getByText('Do You Want To Delete This Data?')).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'No' }));
    expect(screen.getByText('Kumar Electricals')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Delete Kumar Electricals' }));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Yes. Delete Data' }));
    await vi.waitFor(() => expect(screen.queryByText('Kumar Electricals')).toBeNull());
    expect(api.calls('delete', '/members/8')).toHaveLength(1);
  });

  it('shows a loading state while the list loads', () => {
    api.pending('/members');
    renderRoutes(routes, '/members');
    expect(screen.getByRole('status', { name: 'Loading' })).toBeInTheDocument();
  });

  it('shows the backend message when the list fails, and Retry reloads it', async () => {
    api.fail('get', '/members', 500, 'Database unavailable');
    renderRoutes(routes, '/members');
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Database unavailable');
    expect(notify.error).toHaveBeenCalledWith('Database unavailable');
    db = mockMasters();
    await userEvent.click(within(alert).getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Kumar Electricals')).toBeInTheDocument();
  });

  it('shows the backend validation message and disables Submit while saving', async () => {
    api.fail('post', '/members', 422, 'Validation failed', [{ path: 'body.email', message: 'Invalid email' }]);
    renderRoutes(routes, '/members');
    await screen.findByText('Kumar Electricals');
    await userEvent.type(screen.getByPlaceholderText('Full Name'), 'Zenith Logistics');
    await userEvent.type(screen.getByPlaceholderText('Landmark'), 'Ring Road');
    await userEvent.click(screen.getByRole('button', { name: 'Submit' }));
    await vi.waitFor(() => expect(notify.error).toHaveBeenCalledWith('email: Invalid email'));
    expect(screen.getByPlaceholderText('Full Name')).toHaveValue('Zenith Logistics');

    api.pending('/members', 'post');
    await userEvent.click(screen.getByRole('button', { name: 'Submit' }));
    expect(screen.getByRole('button', { name: 'Submit' })).toBeDisabled();
  });

  it('a delete refused by the backend shows its message and keeps the row', async () => {
    api.fail('delete', '/members/8', 409, 'Customer is in use');
    renderRoutes(routes, '/members');
    await userEvent.click(await screen.findByRole('button', { name: 'Delete Kumar Electricals' }));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Yes. Delete Data' }));
    await vi.waitFor(() => expect(notify.error).toHaveBeenCalledWith('Customer is in use'));
    expect(screen.getByText('Kumar Electricals')).toBeInTheDocument();
  });
});

describe('MemberEditPage (update_member)', () => {
  it('prefills every field and requires Phone number', async () => {
    renderRoutes(routes, '/members/1/edit');
    expect(await screen.findByRole('heading', { level: 1, name: 'Update Member Details' })).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Full Name')).toHaveValue('Shree Ganesh Textiles');
    expect(screen.getByPlaceholderText('Phone number')).toHaveValue('9825012345');
    expect(screen.getByPlaceholderText('Phone number')).toBeRequired();
    expect(screen.getByPlaceholderText('Phone number1')).toHaveValue('9825054321');
    expect(screen.getByPlaceholderText('Email')).toHaveValue('accounts@shreeganesh.example');
    expect(screen.getByPlaceholderText('City')).toHaveValue('Surat');
  });

  it('updates, alerts and returns to the list', async () => {
    renderRoutes(routes, '/members/1/edit');
    await screen.findByDisplayValue('Shree Ganesh Textiles');
    await userEvent.clear(screen.getByPlaceholderText('Full Name'));
    await userEvent.type(screen.getByPlaceholderText('Full Name'), 'Shree Ganesh Mills');
    await userEvent.click(screen.getByRole('button', { name: 'Submit' }));
    await vi.waitFor(() => expect(notify.success).toHaveBeenCalledWith('Member Details Updated Successfully..'));
    expect(await screen.findByRole('heading', { level: 1, name: 'Add Customer' })).toBeInTheDocument();
    expect(await screen.findByText('Shree Ganesh Mills')).toBeInTheDocument();
    expect(api.last('put', '/members/1')?.body).toMatchObject({ name: 'Shree Ganesh Mills', phone: '9825012345', city: 'Surat' });
  });

  it('shows a load error (not "not found") when the backend fails', async () => {
    api.fail('get', '/members/1', 500, 'Database unavailable');
    renderRoutes(routes, '/members/1/edit');
    expect(await screen.findByRole('alert')).toHaveTextContent('Database unavailable');
    expect(screen.queryByText(/member not found/i)).toBeNull();
  });

  it('shows not found for an unknown member', async () => {
    renderRoutes(routes, '/members/999/edit');
    expect(await screen.findByText(/member not found/i)).toBeInTheDocument();
  });
});
