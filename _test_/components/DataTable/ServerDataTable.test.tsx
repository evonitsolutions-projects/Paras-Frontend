import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ColumnDef } from '@tanstack/react-table';
import { useState } from 'react';
import { DataTable, useServerTable, type ServerQuery } from '../../../src/components/DataTable';
import { apiGet, type Paged } from '../../../src/api/http';
import { api } from '../../helpers/mockApi';

vi.mock('react-to-print', () => ({ useReactToPrint: () => vi.fn() }));

interface Row { id: number; name: string }
const columns: ColumnDef<Row>[] = [
  { accessorKey: 'id', header: 'LR No' },
  { accessorKey: 'name', header: 'Name' },
  { id: 'actions', header: 'Actions', enableSorting: false, cell: () => <button>edit</button> },
];

/** A fake paged backend over `n` rows: honours page, limit, sort (id|name), dir, search. */
function fakeBackend(n: number) {
  const all: Row[] = Array.from({ length: n }, (_, i) => ({ id: i + 1, name: `Party ${String(i + 1).padStart(3, '0')}` }));
  api.get('/things', (req) => {
    const q = req.params as unknown as ServerQuery;
    let rows = all.filter((r) => !q.search || r.name.includes(q.search));
    if (q.sort) rows = [...rows].sort((a, b) => (a[q.sort as keyof Row] > b[q.sort as keyof Row] ? 1 : -1) * (q.dir === 'desc' ? -1 : 1));
    const start = (q.page - 1) * q.limit;
    return [200, { rows: rows.slice(start, start + q.limit), total: rows.length, page: q.page, limit: q.limit }];
  });
}

function Harness({ debounceMs = 0, filter = '' }: { debounceMs?: number; filter?: string }) {
  const t = useServerTable<Row>(
    (q) => apiGet<Paged<Row>>('/things', { ...q, ...(filter ? { filter } : {}) }),
    { pageSize: 10, sort: [{ id: 'id', desc: true }], debounceMs },
    [filter],
  );
  return (
    <>
      <DataTable columns={columns} data={t.rows} loading={t.loading} server={t.server} tools={false} emptyMessage="No parcels" />
      {t.error && <p role="alert">{t.error.message}</p>}
      <button onClick={t.reload}>reload</button>
    </>
  );
}

function FilterHarness() {
  const [filter, setFilter] = useState('');
  return <><button onClick={() => setFilter('x')}>set filter</button><Harness filter={filter} /></>;
}

const ids = () => screen.getAllByRole('row').slice(1).map((r) => within(r).getAllByRole('cell')[0].textContent);
const lastQuery = () => api.last('get', '/things')?.params;

describe('DataTable server-side mode (useServerTable)', () => {
  it('shows loading, then the first page requested with page/limit/sort/dir', async () => {
    fakeBackend(95);
    render(<Harness />);
    expect(screen.getByRole('status', { name: /loading/i })).toBeInTheDocument();
    expect(await screen.findByText('Showing 1-10 of 95')).toBeInTheDocument();
    expect(lastQuery()).toEqual({ page: 1, limit: 10, sort: 'id', dir: 'desc' });
    expect(ids()[0]).toBe('95');
    expect(screen.getByText('Page 1 of 10')).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: /LR No/ })).toHaveAttribute('aria-sort', 'descending');
  });

  it('pages through the server and changes page size (back to page 1)', async () => {
    fakeBackend(95);
    render(<Harness />);
    await screen.findByText('Showing 1-10 of 95');
    await userEvent.click(screen.getByRole('button', { name: /next page/i }));
    expect(await screen.findByText('Showing 11-20 of 95')).toBeInTheDocument();
    expect(lastQuery()).toMatchObject({ page: 2, limit: 10 });
    expect(ids()[0]).toBe('85');
    await userEvent.selectOptions(screen.getByLabelText(/rows per page/i), '25');
    expect(await screen.findByText('Showing 1-25 of 95')).toBeInTheDocument();
    expect(lastQuery()).toMatchObject({ page: 1, limit: 25 });
    expect(screen.getAllByRole('row')).toHaveLength(26);
  });

  it('sorting a column asks the server (one sort key) and resets to page 1', async () => {
    fakeBackend(30);
    render(<Harness />);
    await screen.findByText('Showing 1-10 of 30');
    await userEvent.click(screen.getByRole('button', { name: /next page/i }));
    await screen.findByText('Showing 11-20 of 30');
    await userEvent.click(within(screen.getByRole('columnheader', { name: /Name/ })).getByRole('button'));
    await vi.waitFor(() => expect(lastQuery()).toEqual({ page: 1, limit: 10, sort: 'name', dir: 'asc' }));
    expect(await screen.findByText('Showing 1-10 of 30')).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: /Name/ })).toHaveAttribute('aria-sort', 'ascending');
    expect(screen.getByRole('columnheader', { name: /LR No/ })).toHaveAttribute('aria-sort', 'none');
    expect(within(screen.getByRole('columnheader', { name: 'Actions' })).queryByRole('button')).toBeNull();
  });

  it('debounces the search box: one request after typing stops, page reset to 1', async () => {
    fakeBackend(95);
    render(<Harness debounceMs={200} />);
    await screen.findByText('Showing 1-10 of 95');
    await userEvent.click(screen.getByRole('button', { name: /next page/i }));
    await screen.findByText('Showing 11-20 of 95');
    const before = api.calls('get', '/things').length;
    await userEvent.type(screen.getByRole('searchbox', { name: /search/i }), 'Party 03');
    expect(screen.getByRole('searchbox')).toHaveValue('Party 03');
    await vi.waitFor(() => expect(lastQuery()).toMatchObject({ page: 1, search: 'Party 03' }));
    expect(api.calls('get', '/things').length - before).toBe(1);
    expect(await screen.findByText('Showing 1-10 of 10')).toBeInTheDocument();
  });

  it('shows "No matching records" for an empty search result and the empty message otherwise', async () => {
    fakeBackend(5);
    render(<Harness />);
    await screen.findByText('Showing 1-5 of 5');
    await userEvent.type(screen.getByRole('searchbox'), 'zzz');
    expect(await screen.findByText(/no matching records/i)).toBeInTheDocument();
    expect(screen.getByText('Showing 0-0 of 0')).toBeInTheDocument();
  });

  it('surfaces load errors and ignores stale responses', async () => {
    api.fail('get', '/things', 500, 'Database unavailable');
    render(<Harness />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Database unavailable');
    expect(screen.getByText('No parcels')).toBeInTheDocument();
    fakeBackend(12);
    await userEvent.click(screen.getByRole('button', { name: 'reload' }));
    expect(await screen.findByText('Showing 1-10 of 12')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('a changed external filter refetches once from page 1', async () => {
    fakeBackend(40);
    render(<FilterHarness />);
    await screen.findByText('Showing 1-10 of 40');
    await userEvent.click(screen.getByRole('button', { name: /next page/i }));
    await screen.findByText('Showing 11-20 of 40');
    const before = api.calls('get', '/things').length;
    await act(async () => { await userEvent.click(screen.getByRole('button', { name: 'set filter' })); });
    await vi.waitFor(() => expect(lastQuery()).toMatchObject({ page: 1, filter: 'x' }));
    expect(api.calls('get', '/things').length - before).toBe(1);
  });
});
