import './spinner.css';

export function Spinner({ label = 'Loading' }: { label?: string }) {
  return (
    <span role="status" aria-label={label} className="spinner">
      <span className="spinner__ring" aria-hidden="true" />
    </span>
  );
}
