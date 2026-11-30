import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ColumnDef } from '@tanstack/react-table';
import { DataTable } from '../../../src/components/DataTable';
import * as csv from '../../../src/utils/csv';

const print = vi.fn();
vi.mock('react-to-print', () => ({ useReactToPrint: () => print }));

interface Row { id: number; name: string; amount: number }
const columns: ColumnDef<Row>[] = [
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'amount', header: 'Amount' },
  { id: 'actions', header: 'Actions', cell: () => <button>edit</button> },
];
const make = (n: number): Row[] => Array.from({ length: n }, (_, i) => ({ id: i + 1, name: `Party ${String(i + 1).padStart(3, '0')}`, amount: (i * 7) % 50 }));
const names = () => screen.getAllByRole('row').slice(1).map((r) => within(r).getAllByRole('cell')[0].textContent);

describe('DataTable', () => {
  it('renders headers and rows with default page size 10', () => {
    render(<DataTable columns={columns} data={make(25)} />);
    expect(screen.getAllByRole('row')).toHaveLength(11);
    expect(screen.getByRole('columnheader', { name: /Name/ })).toBeInTheDocument();
    expect(screen.getByText('Showing 1-10 of 25')).toBeInTheDocument();
  });
  it('paginates and changes page size', async () => {
    render(<DataTable columns={columns} data={make(25)} />);
    await userEvent.click(screen.getByRole('button', { name: /next page/i }));
    expect(screen.getByText('Showing 11-20 of 25')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /previous page/i })).toBeEnabled();
    await userEvent.click(screen.getByRole('button', { name: /next page/i }));
    expect(screen.getByRole('button', { name: /next page/i })).toBeDisabled();
    expect(screen.getByText('Showing 21-25 of 25')).toBeInTheDocument();
    await userEvent.selectOptions(screen.getByLabelText(/rows per page/i), '25');
    expect(screen.getByText('Showing 1-25 of 25')).toBeInTheDocument();
    expect(within(screen.getByLabelText(/rows per page/i)).getAllByRole('option').map((o) => o.textContent)).toEqual(['10', '25', '50']);
  });
  it('custom pageSizeOptions', () => {
    render(<DataTable columns={columns} data={make(25)} pageSizeOptions={[5, 15]} />);
    expect(screen.getAllByRole('row')).toHaveLength(6);
  });
  it('sorts by column click with aria-sort', async () => {
    render(<DataTable columns={columns} data={[{ id: 1, name: 'B', amount: 1 }, { id: 2, name: 'A', amount: 2 }, { id: 3, name: 'C', amount: 3 }]} />);
    const th = screen.getByRole('columnheader', { name: /Name/ });
    expect(th).toHaveAttribute('aria-sort', 'none');
    await userEvent.click(within(th).getByRole('button'));
    expect(th).toHaveAttribute('aria-sort', 'ascending');
    expect(names()).toEqual(['A', 'B', 'C']);
    await userEvent.click(within(th).getByRole('button'));
    expect(th).toHaveAttribute('aria-sort', 'descending');
    expect(names()).toEqual(['C', 'B', 'A']);
  });
  it('non-accessor column is not sortable', () => {
    render(<DataTable columns={columns} data={make(3)} />);
    expect(within(screen.getByRole('columnheader', { name: 'Actions' })).queryByRole('button')).toBeNull();
  });
  it('initialSort applied', () => {
    render(<DataTable columns={columns} data={make(3)} initialSort={[{ id: 'name', desc: true }]} />);
    expect(names()).toEqual(['Party 003', 'Party 002', 'Party 001']);
    expect(screen.getByRole('columnheader', { name: /Name/ })).toHaveAttribute('aria-sort', 'descending');
  });
  it('global search filters and resets page', async () => {
    render(<DataTable columns={columns} data={make(40)} />);
    await userEvent.click(screen.getByRole('button', { name: /next page/i }));
    await userEvent.type(screen.getByRole('searchbox', { name: /search/i }), 'Party 03');
    expect(screen.getByText('Showing 1-10 of 10')).toBeInTheDocument();
  });
  it('searchable=false hides search', () => {
    render(<DataTable columns={columns} data={make(3)} searchable={false} />);
    expect(screen.queryByRole('searchbox')).toBeNull();
  });
  it('empty state when no data and when no search matches', async () => {
    const { rerender } = render(<DataTable columns={columns} data={[]} emptyMessage="No parcels" />);
    expect(screen.getByText('No parcels')).toBeInTheDocument();
    expect(screen.getByText('Showing 0-0 of 0')).toBeInTheDocument();
    rerender(<DataTable columns={columns} data={make(3)} />);
    await userEvent.type(screen.getByRole('searchbox'), 'zzzz');
    expect(screen.getByText(/no matching/i)).toBeInTheDocument();
  });
  it('loading state', () => {
    render(<DataTable columns={columns} data={make(3)} loading />);
    expect(screen.getByRole('status', { name: /loading/i })).toBeInTheDocument();
    expect(screen.queryByText('Party 001')).toBeNull();
  });
  it('CSV export exports all filtered rows (not just page) with accessor columns only', async () => {
    const spy = vi.spyOn(csv, 'downloadCsv').mockImplementation(() => {});
    render(<DataTable columns={columns} data={make(25)} exportFileName="parties.csv" />);
    await userEvent.click(screen.getByRole('button', { name: /export csv/i }));
    expect(spy).toHaveBeenCalledTimes(1);
    const [file, content] = spy.mock.calls[0];
    expect(file).toBe('parties.csv');
    const lines = content.split('\r\n');
    expect(lines[0]).toBe('Name,Amount');
    expect(lines).toHaveLength(26);
    expect(lines[1]).toBe('Party 001,0');
    spy.mockRestore();
  });
  it('print button triggers print', async () => {
    render(<DataTable columns={columns} data={make(3)} />);
    await userEvent.click(screen.getByRole('button', { name: /print/i }));
    expect(print).toHaveBeenCalled();
  });
  it('handles 2000 rows quickly by rendering only one page', () => {
    render(<DataTable columns={columns} data={make(2000)} />);
    expect(screen.getAllByRole('row')).toHaveLength(11);
    expect(screen.getByText('Showing 1-10 of 2000')).toBeInTheDocument();
  });

  it('can hide the export/print tools and start on a chosen page size', () => {
    render(<DataTable columns={columns} data={make(60)} tools={false} pageSizeOptions={[10, 25, 50, 100]} initialPageSize={25} />);
    expect(screen.queryByRole('button', { name: /export csv/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /^print$/i })).toBeNull();
    expect(screen.getByText('Showing 1-25 of 60')).toBeInTheDocument();
  });
});
