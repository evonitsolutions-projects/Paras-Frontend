import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { GroupsPage } from '../../../src/features/groups/pages/GroupsPage';
import { GroupEditPage } from '../../../src/features/groups/pages/GroupEditPage';
import { GroupMembersPage } from '../../../src/features/groups/pages/GroupMembersPage';
import { notify } from '../../../src/utils/notify';
import { renderRoutes } from '../renderPage';
import { api } from '../../helpers/mockApi';
import { mockMasters } from '../../fixtures/masters';

vi.mock('../../../src/utils/notify', () => ({ notify: { success: vi.fn(), error: vi.fn() } }));
let db: ReturnType<typeof mockMasters>;
beforeEach(() => { db = mockMasters(); vi.clearAllMocks(); vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(2026, 10, 21, 10, 0)); });
afterEach(() => vi.useRealTimers());

const routes = [
  { path: '/groups', element: <GroupsPage /> },
  { path: '/groups/members', element: <GroupMembersPage /> },
  { path: '/groups/:id/edit', element: <GroupEditPage /> },
];

describe('GroupsPage (create_group)', () => {
  it('shows the Create Group form and GROUP DETAILS list', async () => {
    renderRoutes(routes, '/groups');
    expect(await screen.findByRole('heading', { level: 1, name: 'Create Group' })).toBeInTheDocument();
    expect(screen.getByLabelText(/^Group Name/)).toBeRequired();
    expect(screen.getByLabelText(/^Description/)).not.toBeRequired();
    expect(screen.getByRole('button', { name: 'Create Group' })).toBeInTheDocument();
    const table = screen.getByRole('table');
    expect(screen.getByRole('heading', { name: 'GROUP DETAILS' })).toBeInTheDocument();
    expect(within(table).getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['Sr.No.', 'Name', 'Description', 'Created Date', 'Action']);
    const row = (await within(table).findByText('Monthly Billing')).closest('tr')!;
    expect(within(row).getByText('2026-05-05')).toBeInTheDocument();
    expect(within(row).getByRole('link', { name: 'Edit Monthly Billing' })).toHaveAttribute('href', '/groups/3/edit');
    expect(screen.queryByLabelText('Search table')).toBeNull();
  });

  it('creates a group dated today with a blank description allowed', async () => {
    renderRoutes(routes, '/groups');
    await screen.findByText('Monthly Billing');
    await userEvent.type(screen.getByLabelText(/^Group Name/), 'Gujarat Parties');
    await userEvent.click(screen.getByRole('button', { name: 'Create Group' }));
    await vi.waitFor(() => expect(notify.success).toHaveBeenCalledWith('Group Created..'));
    const row = (await screen.findByText('Gujarat Parties')).closest('tr')!;
    expect(within(row).getByText('2026-11-21')).toBeInTheDocument();
    expect(screen.getByLabelText(/^Group Name/)).toHaveValue('');
    expect(api.last('post', '/groups')?.body).toEqual({ name: 'Gujarat Parties', description: '' });
  });

  it('deletes through the legacy modal', async () => {
    renderRoutes(routes, '/groups');
    await userEvent.click(await screen.findByRole('button', { name: 'Delete New Customers' }));
    const dialog = screen.getByRole('dialog', { name: 'Delete Group' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Yes. Delete Data' }));
    await vi.waitFor(() => expect(screen.queryByText('New Customers')).toBeNull());
  });
});

describe('GroupEditPage (update_group)', () => {
  it('prefills, requires Description, updates, alerts and returns to the list', async () => {
    renderRoutes(routes, '/groups/1/edit');
    expect(await screen.findByRole('heading', { level: 1, name: 'Update Group' })).toBeInTheDocument();
    expect(screen.getByLabelText(/^Group Name/)).toHaveValue('Surat Textile Parties');
    expect(screen.getByLabelText(/^Description/)).toBeRequired();
    await userEvent.clear(screen.getByLabelText(/^Group Name/));
    await userEvent.type(screen.getByLabelText(/^Group Name/), 'Surat Mills');
    await userEvent.click(screen.getByRole('button', { name: 'Update' }));
    await vi.waitFor(() => expect(notify.success).toHaveBeenCalledWith('Data Updated'));
    expect(await screen.findByRole('heading', { level: 1, name: 'Create Group' })).toBeInTheDocument();
    const row = (await screen.findByText('Surat Mills')).closest('tr')!;
    expect(within(row).getByText('2026-04-02')).toBeInTheDocument();
    expect(api.last('put', '/groups/1')?.body).toEqual({ name: 'Surat Mills', description: 'Regular textile consignors in Surat' });
  });

  it('shows the legacy error alert when the update fails', async () => {
    api.fail('put', '/groups/1', 500, 'boom');
    renderRoutes(routes, '/groups/1/edit');
    await screen.findByRole('heading', { level: 1, name: 'Update Group' });
    await userEvent.click(screen.getByRole('button', { name: 'Update' }));
    await vi.waitFor(() => expect(notify.error).toHaveBeenCalledWith('Error while Updating data'));
  });

  it('shows not found for an unknown group', async () => {
    renderRoutes(routes, '/groups/999/edit');
    expect(await screen.findByText(/group not found/i)).toBeInTheDocument();
  });
});

describe('GroupMembersPage (add_member_group)', () => {
  const select = () => screen.getByLabelText(/^Select Group:/);

  it('shows the group select and a customer table with checkboxes', async () => {
    renderRoutes(routes, '/groups/members');
    expect(await screen.findByRole('heading', { level: 1, name: 'Add Member in Group' })).toBeInTheDocument();
    expect(select()).toBeRequired();
    const placeholder = within(select()).getByRole('option', { name: 'Select Group' }) as HTMLOptionElement;
    expect(placeholder).toBeDisabled();
    expect(within(select()).getAllByRole('option')).toHaveLength(9);
    const table = screen.getByRole('table');
    expect(within(table).getAllByRole('columnheader').map((h) => h.textContent)).toEqual(
      ['Sr.No.', 'Full Name', 'Mobile Number', 'Mobile Number2', 'Email', 'Landmark', 'City', 'State', 'Pin-Code', 'Action']);
    expect(within(table).getAllByRole('checkbox')).toHaveLength(12);
    expect(screen.getByRole('button', { name: 'Submit' })).toBeInTheDocument();
  });

  it('adds the ticked customers to the chosen group and alerts once', async () => {
    renderRoutes(routes, '/groups/members');
    await screen.findByText('Kumar Electricals');
    await userEvent.selectOptions(select(), 'North India Routes');
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select Kumar Electricals' }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select Gupta Medical Agencies' }));
    await userEvent.click(screen.getByRole('button', { name: 'Submit' }));
    await vi.waitFor(() => expect(notify.success).toHaveBeenCalledWith('Members added in Group'));
    expect(notify.success).toHaveBeenCalledTimes(1);
    expect(api.last('post', '/groups/4/members')?.body).toEqual({ customerIds: [8, 9] });
    expect(db.memberships.get(4)).toEqual([8, 9]);
    expect(screen.getByRole('checkbox', { name: 'Select Kumar Electricals' })).not.toBeChecked();
  });

  it('does not save without a group', async () => {
    renderRoutes(routes, '/groups/members');
    await screen.findByText('Kumar Electricals');
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select Kumar Electricals' }));
    await userEvent.click(screen.getByRole('button', { name: 'Submit' }));
    expect(notify.success).not.toHaveBeenCalled();
    expect(api.calls('post')).toHaveLength(0);
  });

  it('asks for a customer when none is ticked', async () => {
    renderRoutes(routes, '/groups/members');
    await screen.findByText('Kumar Electricals');
    await userEvent.selectOptions(select(), 'North India Routes');
    await userEvent.click(screen.getByRole('button', { name: 'Submit' }));
    expect(notify.error).toHaveBeenCalledWith('Select at least one customer');
    expect(notify.success).not.toHaveBeenCalled();
  });

  it('shows the backend message when adding members fails', async () => {
    api.fail('post', '/groups/4/members', 422, 'Validation failed', [{ path: 'body.customerIds', message: 'Unknown customer 8' }]);
    renderRoutes(routes, '/groups/members');
    await screen.findByText('Kumar Electricals');
    await userEvent.selectOptions(select(), 'North India Routes');
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select Kumar Electricals' }));
    await userEvent.click(screen.getByRole('button', { name: 'Submit' }));
    await vi.waitFor(() => expect(notify.error).toHaveBeenCalledWith('customerIds: Unknown customer 8'));
  });
});
