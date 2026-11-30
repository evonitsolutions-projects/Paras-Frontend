import { useId, useState, type FormEvent, type ReactNode } from 'react';
import './hr.css';

interface Props {
  /** Initial values. */
  from?: string;
  to?: string;
  /** The legacy forms differ in whether the dates are required. */
  required?: boolean;
  submitLabel: string;
  onSubmit: (range: { from: string; to: string }) => void;
  /** Extra controls (e.g. a link button) placed after the submit button. */
  children?: ReactNode;
}

/** The legacy "From" / "To" / submit filter row. No range validation, as in the PHP. */
export function RangeForm({ from = '', to = '', required = false, submitLabel, onSubmit, children }: Props) {
  const id = useId();
  const [range, setRange] = useState({ from, to });
  const submit = (e: FormEvent) => { e.preventDefault(); onSubmit(range); };
  return (
    <form className="filter-panel filter-bar hr-range no-print" onSubmit={submit} aria-label={submitLabel}>
      <div className="field">
        <label htmlFor={`${id}-from`}>From</label>
        <input id={`${id}-from`} className="control" type="date" required={required} value={range.from} onChange={(e) => setRange({ ...range, from: e.target.value })} />
      </div>
      <div className="field">
        <label htmlFor={`${id}-to`}>To</label>
        <input id={`${id}-to`} className="control" type="date" required={required} value={range.to} onChange={(e) => setRange({ ...range, to: e.target.value })} />
      </div>
      <button type="submit" className="btn btn--primary">{submitLabel}</button>
      {children}
    </form>
  );
}
