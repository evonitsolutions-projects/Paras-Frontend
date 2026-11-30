import { Printer } from 'lucide-react';

/** Screen-only bar above a report print sheet (the page also opens the print dialog on load, as before). */
export function PrintToolbar() {
  return (
    <div className="print-toolbar no-print">
      <div className="print-toolbar__actions">
        <button type="button" className="btn btn--primary" onClick={() => window.print()}>
          <Printer size={16} aria-hidden="true" /> Print
        </button>
      </div>
    </div>
  );
}
