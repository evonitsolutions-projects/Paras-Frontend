import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { Input } from '../../../components/FormField';

interface Props {
  /** "Add New City" / "Add New Material". */
  title: string;
  /** Accessible name of the single unlabeled text input. */
  inputLabel: string;
  /** Block empty submits in the browser (the legacy city modal has no empty check of its own). */
  required?: boolean;
  onAdd: (name: string) => Promise<void> | void;
  onClose: () => void;
}

/** The legacy Bootstrap modal: title, one text input, an Add button and a close X. */
export function QuickAddModal({ title, inputLabel, required = false, onAdd, onClose }: Props) {
  const id = useId();
  const [name, setName] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => { onCloseRef.current = onClose; });

  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onCloseRef.current(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const submit = (e: FormEvent) => { e.preventDefault(); void onAdd(name); };

  return createPortal(
    <div className="dialog-backdrop no-print" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-labelledby={`${id}-t`} className="dialog">
        <div className="parcel-modal__head">
          <h2 id={`${id}-t`} className="dialog__title">{title}</h2>
          <button type="button" className="btn btn--sm btn--icon btn--ghost" aria-label="Close" onClick={onClose}><X size={16} aria-hidden="true" /></button>
        </div>
        <form onSubmit={submit}>
          <Input ref={inputRef} aria-label={inputLabel} required={required} value={name} onChange={(e) => setName(e.target.value)} />
          <div className="dialog__actions">
            <button type="submit" className="btn btn--primary">Add</button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
