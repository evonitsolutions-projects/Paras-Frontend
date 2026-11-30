import { useId } from 'react';
import './date-range.css';

interface Props {
  from: string;
  to: string;
  onChange: (range: { from: string; to: string }) => void;
}

export const isValidRange = (from: string, to: string): boolean => !from || !to || from <= to;

export function DateRange({ from, to, onChange }: Props) {
  const id = useId();
  const valid = isValidRange(from, to);
  const errId = `${id}-err`;
  const common = { 'aria-invalid': !valid ? (true as const) : undefined, 'aria-describedby': !valid ? errId : undefined };
  return (
    <div className="date-range">
      <div className="date-range__inputs">
        <div className="field">
          <label htmlFor={`${id}-from`}>From</label>
          <input id={`${id}-from`} type="date" value={from} max={to || undefined} onChange={(e) => onChange({ from: e.target.value, to })} {...common} />
        </div>
        <div className="field">
          <label htmlFor={`${id}-to`}>To</label>
          <input id={`${id}-to`} type="date" value={to} min={from || undefined} onChange={(e) => onChange({ from, to: e.target.value })} {...common} />
        </div>
      </div>
      {!valid && <div id={errId} role="alert" className="field__error">From date must be on or before the To date.</div>}
    </div>
  );
}
