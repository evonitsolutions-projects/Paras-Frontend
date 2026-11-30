import { useRef, type ReactNode } from 'react';
import { useReactToPrint } from 'react-to-print';
import { Printer } from 'lucide-react';
import './print-area.css';

interface Props { title?: string; children: ReactNode; className?: string }

/** On screen: a toolbar over a centred paper sheet. Printed: only the sheet, black on white. */
export function PrintArea({ title, children, className = '' }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const print = useReactToPrint({ contentRef: ref, documentTitle: title });
  return (
    <div className={`print-area-wrap ${className}`.trim()}>
      <div className="no-print print-toolbar print-area__bar">
        {title && <span className="print-toolbar__title" aria-hidden="true">{title}</span>}
        <div className="print-toolbar__actions">
          <button type="button" className="btn btn--primary" onClick={() => print()}>
            <Printer size={16} aria-hidden="true" /> Print
          </button>
        </div>
      </div>
      <div ref={ref} className="print-area print-sheet">{children}</div>
    </div>
  );
}
