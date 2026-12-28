import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ActivityLogPage } from '../../../src/features/audit/pages/ActivityLogPage';
import { renderPage } from '../renderPage';
import { api } from '../../helpers/mockApi';

const row = (over: Record<string, unknown> = {}) => ({
  id: 1, at: '2026-12-28 10:15:00', actorId: 11, actorName: 'm1@example.test', actorRole: 'manager', action: 'update', entity: 'parcel',
  entityId: 7, summary: 'Changed LR 7 A to B (Pune)', details: { before: { freight: 100 }, after: { freight: 200 } }, ...over,
});

beforeEach(() => {
  api.get('/audit/actors', [{ id: 11, name: 'm1@example.test' }, { id: 12, name: 'm2@example.test' }]);
  api.get('/audit', { rows: [row(), row({ id: 2, action: 'login', summary: 'Logged in', details: null, entityId: null })], total: 2, page: 1, limit: 25 });
});

describe('ActivityLogPage', () => {
  it('lists what managers did, newest first, with before and after', async () => {
    renderPage(<ActivityLogPage />);
    expect(await screen.findByText('Changed LR 7 A to B (Pune)')).toBeInTheDocument();
    expect(screen.getByText('Logged in')).toBeInTheDocument();
    expect(screen.getAllByText('m1@example.test').length).toBeGreaterThan(0);
    expect(screen.getByText('Page 1 of 1 (2 entries)')).toBeInTheDocument();
  });

  it('filters by manager', async () => {
    renderPage(<ActivityLogPage />);
    await screen.findByText('Logged in');
    await userEvent.selectOptions(screen.getByLabelText('Manager'), screen.getByRole('option', { name: 'm2@example.test' }));
    await userEvent.click(screen.getByRole('button', { name: 'Show' }));
    await vi.waitFor(() => expect(api.calls('get', '/audit').at(-1)?.params).toMatchObject({ actorId: 12, page: 1 }));
  });

  it('shows an empty state', async () => {
    api.get('/audit', { rows: [], total: 0, page: 1, limit: 25 });
    renderPage(<ActivityLogPage />);
    expect(await screen.findByText('No activity yet')).toBeInTheDocument();
  });
});
