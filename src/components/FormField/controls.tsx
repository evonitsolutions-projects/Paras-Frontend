import { forwardRef, type InputHTMLAttributes, type ReactElement, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';

/**
 * Visible field label for the legacy "placeholder is the label" forms.
 * When a control has no `id` (i.e. no external <label>/FormField), it is wrapped in `.control-field` and its
 * placeholder (or aria-label) is shown above it as a small caption. The caption is CSS-generated from a data
 * attribute on an aria-hidden span, so it adds no DOM text and does not change the control's accessible name.
 * Pass `fieldLabel={false}` to opt out (e.g. controls inside table rows) or a string to override the caption.
 */
interface CaptionProps {
  fieldLabel?: string | false;
  /** Class for the caption wrapper (the grid child), e.g. `span-4` inside a `.form-grid`. */
  fieldClassName?: string;
}

const NO_CAPTION_TYPES = new Set(['checkbox', 'radio', 'hidden', 'file', 'submit', 'reset', 'button', 'image', 'range', 'color']);

const tidy = (s: string) => s.replace(/\s*[.:…]+\s*$/, '').trim();

function caption(fieldLabel: string | false | undefined, id: string | undefined, ...fallbacks: (string | undefined)[]): string | null {
  if (fieldLabel === false) return null;
  if (typeof fieldLabel === 'string') return tidy(fieldLabel) || null;
  if (id) return null;
  const text = fallbacks.find((f) => typeof f === 'string' && f.trim());
  return text ? tidy(text) || null : null;
}

/** All-caps legacy captions (e.g. "DESTINATION") are shown in sentence case; the caption is presentational only. */
const sentence = (s: string) => {
  const t = /[A-Z]{3}/.test(s) && s === s.toUpperCase() ? s.charAt(0) + s.slice(1).toLowerCase() : s;
  return t.charAt(0).toUpperCase() + t.slice(1);
};

/**
 * `echoesPlaceholder`: the caption repeats the placeholder, so the in-field placeholder is hidden with CSS
 * (it stays in the DOM, so the accessible name and description do not change).
 */
const echoes = (label: string | null, placeholder: string | undefined) => !!label && !!placeholder && label.toLowerCase() === tidy(placeholder).toLowerCase();

function withCaption(label: string | null, control: ReactElement, wide?: boolean, echoesPlaceholder?: boolean, extra?: string) {
  if (!label) return control;
  const cls = ['control-field', wide && 'control-field--wide', echoesPlaceholder && 'control-field--echo', extra].filter(Boolean).join(' ');
  return (
    <span className={cls}>
      <span className="control-field__label" aria-hidden="true" data-label={sentence(label)} />
      {control}
    </span>
  );
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & CaptionProps>(function Input({ className = '', fieldLabel, fieldClassName, ...rest }, ref) {
  const control = <input ref={ref} className={`control ${className}`.trim()} {...rest} />;
  if (rest.type && NO_CAPTION_TYPES.has(rest.type)) return control;
  const label = caption(fieldLabel, rest.id, rest.placeholder, rest['aria-label']);
  return withCaption(label, control, false, echoes(label, rest.placeholder), fieldClassName);
});

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & CaptionProps>(function Select({ className = '', fieldLabel, fieldClassName, ...rest }, ref) {
  const control = <select ref={ref} className={`control ${className}`.trim()} {...rest} />;
  return withCaption(caption(fieldLabel, rest.id, rest['aria-label']), control, false, false, fieldClassName);
});

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & CaptionProps>(function Textarea({ className = '', fieldLabel, fieldClassName, ...rest }, ref) {
  const control = <textarea ref={ref} className={`control ${className}`.trim()} rows={3} {...rest} />;
  const label = caption(fieldLabel, rest.id, rest.placeholder, rest['aria-label']);
  return withCaption(label, control, true, echoes(label, rest.placeholder), fieldClassName);
});
