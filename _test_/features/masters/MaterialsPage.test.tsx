import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MaterialsPage } from '../../../src/features/materials/pages/MaterialsPage';
import { notify } from '../../../src/utils/notify';
import { renderPage } from '../renderPage';
import { api } from '../../helpers/mockApi';
import { mockMasters } from '../../fixtures/masters';

vi.mock('../../../src/utils/notify', () => ({ notify: { success: vi.fn(), error: vi.fn() } }));
beforeEach(() => { mockMasters(); vi.clearAllMocks(); });

describe('MaterialsPage (add_material)', () => {
  it('shows the form and MATERIAL DETAILS list with delete only', async () => {
    renderPage(<MaterialsPage />);
    expect(await screen.findByRole('heading', { level: 1, name: 'Add Material' })).toBeInTheDocument();
    expect(screen.getByLabelText(/^Material Name/)).toBeRequired();
    expect(screen.getByRole('button', { name: 'Submit' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'MATERIAL DETAILS' })).toBeInTheDocument();
    const table = screen.getByRole('table');
    expect(within(table).getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['Sr.No.', 'Material Name', 'Action']);
    const row = (await within(table).findByText('Steel Pipes')).closest('tr')!;
    expect(within(row).getByText('3')).toBeInTheDocument();
    expect(within(row).getByRole('button', { name: 'Delete Steel Pipes' })).toBeInTheDocument();
    expect(within(row).queryByRole('button', { name: /edit/i })).toBeNull();
    expect(within(row).queryByRole('link', { name: /edit/i })).toBeNull();
    expect(screen.queryByLabelText('Search table')).toBeNull();
  });

  it('adds a material, alerts, clears the field', async () => {
    renderPage(<MaterialsPage />);
    await screen.findByText('Steel Pipes');
    await userEvent.type(screen.getByLabelText(/^Material Name/), 'Jute Sacks');
    await userEvent.click(screen.getByRole('button', { name: 'Submit' }));
    await vi.waitFor(() => expect(notify.success).toHaveBeenCalledWith('Material Added.'));
    expect(await screen.findByText('Jute Sacks')).toBeInTheDocument();
    expect(screen.getByLabelText(/^Material Name/)).toHaveValue('');
    expect(api.last('post', '/materials')?.body).toEqual({ name: 'Jute Sacks' });
  });

  it('deletes through the legacy modal', async () => {
    renderPage(<MaterialsPage />);
    await userEvent.click(await screen.findByRole('button', { name: 'Delete Cement Bags' }));
    const dialog = screen.getByRole('dialog', { name: 'Delete Material' });
    expect(within(dialog).getByText('Do You Want To Delete This Data?')).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Yes. Delete Data' }));
    await vi.waitFor(() => expect(screen.queryByText('Cement Bags')).toBeNull());
    expect(api.calls('delete', '/materials/10')).toHaveLength(1);
  });

  it('shows the backend message when adding fails', async () => {
    api.fail('post', '/materials', 422, 'Validation failed', [{ path: 'body.name', message: 'Too long' }]);
    renderPage(<MaterialsPage />);
    await screen.findByText('Steel Pipes');
    await userEvent.type(screen.getByLabelText(/^Material Name/), 'X');
    await userEvent.click(screen.getByRole('button', { name: 'Submit' }));
    await vi.waitFor(() => expect(notify.error).toHaveBeenCalledWith('name: Too long'));
    expect(notify.success).not.toHaveBeenCalled();
  });
});
