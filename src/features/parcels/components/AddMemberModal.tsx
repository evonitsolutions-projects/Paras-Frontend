import { useEffect, useId, useRef, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { MemberFields } from '../../customers/components/MemberFields';
import { readMember } from '../../customers/components/memberInput';
import type { CustomerInput } from '../../../types/masters';
import '../../masters/components/master.css';

interface Props {
  /** Saves the member; resolve `true` to close the dialog, `false` to keep it open (the caller reports the error). */
  onAdd: (input: CustomerInput) => Promise<boolean>;
  onClose: () => void;
}

/**
 * add_member.php's form (same six fields) in a dialog over Add Parcel, so a half-filled parcel survives adding a
 * consignor / consignee that is not a member yet.
 */
export function AddMemberModal({ onAdd, onClose }: Props) {
  const id = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const busy = useRef(false);
  const onCloseRef = useRef(onClose);
  useEffect(() => { onCloseRef.current = onClose; });

  useEffect(() => {
    dialogRef.current?.querySelector<HTMLInputElement>('input[name="cust_name"]')?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onCloseRef.current(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (busy.current) return;
    busy.current = true;
    try {
      if (await onAdd(readMember(e.currentTarget))) onCloseRef.current();
    } finally {
      busy.current = false;
    }
  };

  return createPortal(
    <div className="dialog-backdrop no-print" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby={`${id}-t`} className="dialog dialog--lg">
        <div className="parcel-modal__head">
          <h2 id={`${id}-t`} className="dialog__title">Add Customer</h2>
          <button type="button" className="btn btn--sm btn--icon btn--ghost" aria-label="Close" onClick={onClose}><X size={16} aria-hidden="true" /></button>
        </div>
        <form onSubmit={(e) => void submit(e)} aria-label="Add Customer">
          <MemberFields />
          <div className="dialog__actions">
            <button type="submit" className="btn btn--primary">Submit</button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
