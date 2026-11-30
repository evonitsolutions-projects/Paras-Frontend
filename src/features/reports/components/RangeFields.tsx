import { useId } from 'react';
import { Input } from '../../../components/FormField';

interface Props {
  fromLabel?: string;
  toLabel?: string;
  from: string;
  to: string;
  onChange: (range: { from: string; to: string }) => void;
}

/** The legacy date pair: both required, today by default. */
export function RangeFields({ fromLabel = 'From', toLabel = 'To', from, to, onChange }: Props) {
  const id = useId();
  return (
    <>
      <div className="field"><label htmlFor={`${id}-from`}>{fromLabel}</label><Input id={`${id}-from`} type="date" required value={from} onChange={(e) => onChange({ from: e.target.value, to })} /></div>
      <div className="field"><label htmlFor={`${id}-to`}>{toLabel}</label><Input id={`${id}-to`} type="date" required value={to} onChange={(e) => onChange({ from, to: e.target.value })} /></div>
    </>
  );
}
