import { StrictMode } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useServerTable } from '../../../src/components/DataTable';
import { apiGet, type Paged } from '../../../src/api/http';
import { api } from '../../helpers/mockApi';

function Harness({ filter }: { filter: string }) {
  const t = useServerTable<{ id: number; name: string }>((q) => apiGet<Paged<{ id: number; name: string }>>('/things', { ...q, filter }), { pageSize: 10 }, [filter]);
  return (
    <>
      <ul>{t.rows.map((r) => <li key={r.id}>{r.name}</li>)}</ul>
      <button onClick={t.reload}>reload</button>
    </>
  );
}

describe('useServerTable under React.StrictMode', () => {
  beforeEach(() => {
    api.get('/things', { rows: [{ id: 1, name: 'Alpha' }], total: 1, page: 1, limit: 10 });
  });

  it('sends exactly one request for the first page on mount', async () => {
    render(<StrictMode><Harness filter="" /></StrictMode>);
    expect(await screen.findByText('Alpha')).toBeInTheDocument();
    expect(api.calls('get', '/things')).toHaveLength(1);
    expect(api.calls('get', '/things')[0].params).toMatchObject({ page: 1, limit: 10 });
  });

  it('still re-fetches once on reload and once when deps change', async () => {
    const { rerender } = render(<StrictMode><Harness filter="" /></StrictMode>);
    await screen.findByText('Alpha');
    await userEvent.click(screen.getByText('reload'));
    await screen.findByText('Alpha');
    expect(api.calls('get', '/things')).toHaveLength(2);
    rerender(<StrictMode><Harness filter="x" /></StrictMode>);
    await screen.findByText('Alpha');
    expect(api.calls('get', '/things')).toHaveLength(3);
    expect(api.last('get', '/things')?.params).toMatchObject({ page: 1, filter: 'x' });
  });
});
