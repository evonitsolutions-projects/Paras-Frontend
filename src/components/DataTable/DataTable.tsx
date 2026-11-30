import { useMemo, useRef, useState, type ReactNode } from 'react';
import {
  flexRender, getCoreRowModel, getFilteredRowModel, getPaginationRowModel, getSortedRowModel, useReactTable,
  type ColumnDef, type PaginationState, type SortingState, type Updater,
} from '@tanstack/react-table';
import { useReactToPrint } from 'react-to-print';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Download, Printer, Search } from 'lucide-react';
import { downloadCsv, toCsv } from '../../utils/csv';
import { EmptyState } from '../EmptyState';
import { Spinner } from '../Spinner';
import { cellClass, decorateCell, isNumericHeader, isStatusHeader } from './cellFormat';
import './data-table.css';

export interface DataTableProps<T> {
  columns: ColumnDef<T, any>[]; // eslint-disable-line @typescript-eslint/no-explicit-any
  data: T[];
  searchable?: boolean;
  pageSizeOptions?: number[];
  initialSort?: SortingState;
  loading?: boolean;
  emptyMessage?: string;
  exportFileName?: string;
  getRowId?: (row: T, index: number) => string;
  title?: string;
  /** Export CSV / Print buttons (default true). */
  tools?: boolean;
  /** Defaults to the first page size option. */
  initialPageSize?: number;
  /** Extra class on the outer card (page-specific column styling). */
  className?: string;
  /**
   * Server-side mode: `data` is the current page only; paging, sorting and search are done by the backend.
   * Use `useServerTable` (it builds this object and debounces the search). Column ids are the backend sort keys;
   * set `enableSorting: false` on columns the backend cannot sort. CSV export covers the current page only.
   */
  server?: ServerPaging;
}

/** Controlled paging/sort/search state for server-side mode (see useServerTable). */
export interface ServerPaging {
  /** Total matching rows on the server. */
  total: number;
  /** 1-based page number. */
  page: number;
  pageSize: number;
  /** At most one entry: { id: backend sort key, desc }. Empty = backend default order. */
  sort: SortingState;
  /** Text shown in the search box (undebounced). */
  search: string;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  onSortChange: (sort: SortingState) => void;
  onSearchChange: (text: string) => void;
}

const resolve = <V,>(u: Updater<V>, old: V): V => (typeof u === 'function' ? (u as (o: V) => V)(old) : u);

export function DataTable<T>({
  columns, data, searchable = true, pageSizeOptions = [10, 25, 50], initialSort = [], loading = false,
  emptyMessage = 'No records found', exportFileName = 'export.csv', getRowId, title, tools = true, initialPageSize, className, server,
}: DataTableProps<T>) {
  const [sorting, setSorting] = useState<SortingState>(initialSort);
  const [globalFilter, setGlobalFilter] = useState('');
  const printRef = useRef<HTMLDivElement>(null);
  const print = useReactToPrint({ contentRef: printRef, documentTitle: title });

  const clientOptions = {
    state: { sorting, globalFilter },
    initialState: { pagination: { pageSize: initialPageSize ?? pageSizeOptions[0] ?? 10 } },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    autoResetPageIndex: true,
  };
  const serverPagination: PaginationState | undefined = server && { pageIndex: Math.max(0, server.page - 1), pageSize: server.pageSize };
  const serverOptions = server && serverPagination ? {
    state: { sorting: server.sort, pagination: serverPagination },
    manualPagination: true,
    manualSorting: true,
    manualFiltering: true,
    autoResetPageIndex: false,
    pageCount: Math.ceil(server.total / Math.max(1, server.pageSize)),
    onSortingChange: (u: Updater<SortingState>) => server.onSortChange(resolve(u, server.sort).slice(0, 1)),
    onPaginationChange: (u: Updater<PaginationState>) => {
      const next = resolve(u, serverPagination);
      if (next.pageSize !== serverPagination.pageSize) server.onPageSizeChange(next.pageSize);
      else if (next.pageIndex !== serverPagination.pageIndex) server.onPageChange(next.pageIndex + 1);
    },
  } : undefined;

  const table = useReactTable({
    data, columns, getRowId,
    getCoreRowModel: getCoreRowModel(),
    ...(serverOptions ?? clientOptions),
  });

  const total = server ? server.total : table.getPrePaginationRowModel().rows.length;
  const searchValue = server ? server.search : globalFilter;
  const onSearch = (text: string) => (server ? server.onSearchChange(text) : setGlobalFilter(text));
  const { pageIndex, pageSize } = table.getState().pagination;
  const start = total === 0 ? 0 : pageIndex * pageSize + 1;
  const end = Math.min(total, (pageIndex + 1) * pageSize);
  const rows = table.getRowModel().rows;
  const colCount = table.getVisibleLeafColumns().length;

  const exportCsv = () => {
    const cols = table.getVisibleLeafColumns().filter((c) => c.accessorFn);
    const header = cols.map((c) => (typeof c.columnDef.header === 'string' ? c.columnDef.header : c.id));
    const body = table.getPrePaginationRowModel().rows.map((r) => cols.map((c) => r.getValue(c.id) as string | number | null | undefined));
    downloadCsv(exportFileName, toCsv([header, ...body]));
  };

  const emptyText = useMemo(
    () => (server ? (server.search.trim() && total === 0 ? 'No matching records' : emptyMessage) : data.length > 0 && total === 0 ? 'No matching records' : emptyMessage),
    [server, data.length, total, emptyMessage],
  );

  return (
    <div className={className ? `data-table ${className}` : 'data-table'}>
      {(searchable || tools) && <div className="data-table__toolbar no-print">
        {searchable ? (
          <div className="data-table__search">
            <Search size={16} aria-hidden="true" />
            <input type="search" aria-label="Search table" placeholder="Search..." value={searchValue} onChange={(e) => onSearch(e.target.value)} />
          </div>
        ) : <span />}
        {tools && <div className="data-table__tools">
          <button type="button" className="btn btn--sm" onClick={exportCsv}><Download size={16} aria-hidden="true" /> Export CSV</button>
          <button type="button" className="btn btn--sm" onClick={() => print()}><Printer size={16} aria-hidden="true" /> Print</button>
        </div>}
      </div>}

      <div ref={printRef} className="table-wrap data-table__scroll" aria-busy={loading || undefined}>
        <table className="table">
          <thead>
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                {hg.headers.map((h) => {
                  const sorted = h.column.getIsSorted();
                  const canSort = h.column.getCanSort();
                  const label = h.isPlaceholder ? null : flexRender(h.column.columnDef.header, h.getContext());
                  return (
                    <th key={h.id} scope="col" className={isNumericHeader(h.column.columnDef.header) ? 'num' : undefined} aria-sort={canSort ? (sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : 'none') : undefined}>
                      {canSort ? (
                        <button type="button" className="data-table__sort" onClick={h.column.getToggleSortingHandler()}>
                          {label}
                          {sorted === 'asc' ? <ArrowUp size={14} aria-hidden="true" /> : sorted === 'desc' ? <ArrowDown size={14} aria-hidden="true" /> : <ArrowUpDown size={14} aria-hidden="true" className="data-table__sort-idle" />}
                        </button>
                      ) : label}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={colCount} className="data-table__state"><Spinner label="Loading" /></td></tr>
            ) : rows.length === 0 ? (
              <tr><td colSpan={colCount}><EmptyState title={emptyText} /></td></tr>
            ) : rows.map((row) => (
              <tr key={row.id}>
                {row.getVisibleCells().map((cell) => {
                  const ctx = cell.getContext();
                  const def = cell.column.columnDef;
                  // Status columns are plain value formatters: call them so a "Paid"/"To Pay" string can render as a badge.
                  const content = isStatusHeader(def.header) && typeof def.cell === 'function'
                    ? (def.cell as (c: typeof ctx) => ReactNode)(ctx)
                    : flexRender(def.cell, ctx);
                  return <td key={cell.id} className={cellClass(def.header, content)}>{decorateCell(content)}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="data-table__footer no-print">
        <span className="data-table__count" aria-live="polite">{`Showing ${start}-${end} of ${total}`}</span>
        <div className="data-table__pager">
          <label className="data-table__size">
            Rows per page
            <select value={pageSize} onChange={(e) => table.setPageSize(Number(e.target.value))}>
              {pageSizeOptions.map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
          <button type="button" className="btn btn--sm btn--icon" aria-label="Previous page" disabled={!table.getCanPreviousPage()} onClick={() => table.previousPage()}><ChevronLeft size={16} aria-hidden="true" /></button>
          <span className="data-table__page">Page {total === 0 ? 0 : pageIndex + 1} of {table.getPageCount()}</span>
          <button type="button" className="btn btn--sm btn--icon" aria-label="Next page" disabled={!table.getCanNextPage()} onClick={() => table.nextPage()}><ChevronRight size={16} aria-hidden="true" /></button>
        </div>
      </div>
    </div>
  );
}
