import type { ReactNode } from 'react';
import { Spinner } from '../../../components/Spinner';
import { cellClass, decorateCell, isNumericHeader } from '../../../components/DataTable/cellFormat';

export interface PlainColumn<T> { header: string; cell: (row: T) => ReactNode }

interface Props<T> {
  columns: PlainColumn<T>[];
  rows: T[];
  rowKey: (row: T) => number | string;
  loading?: boolean;
  emptyMessage?: string;
  /** Load failure message (shown instead of the empty message), with an optional Retry button. */
  error?: string | null;
  onRetry?: () => void;
  /** Optional extra class for a body row (e.g. to highlight picked rows). */
  rowClassName?: (row: T) => string | undefined;
}

/** The legacy master lists: every row, no search box, no paging. */
export function PlainTable<T>({ columns, rows, rowKey, loading = false, emptyMessage = 'No records found', error, onRetry, rowClassName }: Props<T>) {
  return (
    <div className="table-wrap" aria-busy={loading || undefined}>
      <table className="table">
        <thead>
          <tr>{columns.map((c) => <th key={c.header} scope="col" className={isNumericHeader(c.header) ? 'num' : undefined}>{c.header}</th>)}</tr>
        </thead>
        <tbody>
          {loading && rows.length === 0 && (
            <tr><td colSpan={columns.length} className="plain-table__empty"><Spinner label="Loading" /></td></tr>
          )}
          {!loading && error && (
            <tr><td colSpan={columns.length} className="plain-table__empty" role="alert">
              {error}{onRetry && <> <button type="button" className="btn btn--sm" onClick={onRetry}>Retry</button></>}
            </td></tr>
          )}
          {!loading && !error && rows.length === 0 && (
            <tr><td colSpan={columns.length} className="plain-table__empty table-empty">{emptyMessage}</td></tr>
          )}
          {rows.map((r) => (
            <tr key={rowKey(r)} className={rowClassName?.(r)}>{columns.map((c) => <PlainCell key={c.header} header={c.header} content={c.cell(r)} />)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function PlainCell({ header, content }: { header: string; content: ReactNode }) {
  return <td className={cellClass(header, content)}>{decorateCell(content)}</td>;
}
