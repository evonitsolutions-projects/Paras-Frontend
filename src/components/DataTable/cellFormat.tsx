import type { ReactNode } from 'react';

/** Columns that are plainly amounts/counts: right-aligned with tabular figures (presentational only). */
const NUMERIC_HEADERS = new Set(['total amt', 'total amt paid', 'total amt to pay', 'no of pkgs', 'weight', 'amount', 'total amount', 'salary', 'per day salary']);

export const isNumericHeader = (header: unknown): boolean =>
  typeof header === 'string' && NUMERIC_HEADERS.has(header.trim().toLowerCase());

/** Columns whose cells are a plain status string (e.g. "Status Of Amt"). */
export const isStatusHeader = (header: unknown): boolean => typeof header === 'string' && /^status\b/i.test(header.trim());

/** Short figure-like values (dates, phone numbers, ids) should not wrap mid-value. */
const FIGURE = /^[\d\s\-/.:,+]{1,24}$/;

/** Presentational class for a body cell: `num` for amount/count columns, `nowrap` for figure-like values. */
export function cellClass(header: unknown, content: ReactNode): string | undefined {
  if (isNumericHeader(header)) return 'num';
  if ((typeof content === 'string' || typeof content === 'number') && FIGURE.test(String(content))) return 'nowrap';
  return undefined;
}

const STATUS_VARIANT: Record<string, string> = { Paid: 'success', 'To Pay': 'warning' };

/** Renders a cell value that is plainly "Paid" / "To Pay" as a pill badge; the text itself is unchanged. */
export function decorateCell(content: ReactNode): ReactNode {
  if (typeof content === 'string' && STATUS_VARIANT[content]) {
    return <span className={`badge badge--${STATUS_VARIANT[content]}`}>{content}</span>;
  }
  return content;
}
