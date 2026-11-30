import { cloneElement, isValidElement, useId, type ReactElement, type ReactNode } from 'react';

export interface FieldControlProps {
  id: string;
  required?: boolean;
  'aria-invalid'?: boolean;
  'aria-describedby'?: string;
}

interface Props {
  label: string;
  id?: string;
  hint?: ReactNode;
  error?: string;
  required?: boolean;
  /** Extra class on the field wrapper (e.g. `span-12` inside a `.form-grid`). */
  className?: string;
  children: ReactElement | ((props: FieldControlProps) => ReactNode);
}

export function FormField({ label, id, hint, error, required, className, children }: Props) {
  const auto = useId();
  const fieldId = id ?? auto;
  const hintId = `${fieldId}-hint`;
  const errorId = `${fieldId}-error`;
  const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(' ') || undefined;
  const controlProps: FieldControlProps = {
    id: fieldId,
    ...(required ? { required: true } : {}),
    ...(error ? { 'aria-invalid': true } : {}),
    ...(describedBy ? { 'aria-describedby': describedBy } : {}),
  };
  const control = typeof children === 'function' ? children(controlProps) : isValidElement(children) ? cloneElement(children as ReactElement<FieldControlProps>, controlProps) : children;

  return (
    <div className={className ? `field ${className}` : 'field'}>
      <label htmlFor={fieldId}>
        {label}
        {required && <span className="field__req" aria-hidden="true"> *</span>}
      </label>
      {control}
      {hint && <div id={hintId} className="field__hint">{hint}</div>}
      {error && <div id={errorId} className="field__error" role="alert">{error}</div>}
    </div>
  );
}
