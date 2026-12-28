import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import './async-select.css';

export interface Option { value: string | number; label: string }

interface Props {
  loadOptions: (query: string) => Promise<Option[]>;
  onChange: (option: Option) => void;
  /** Called when the user edits the text, so a previously chosen option is no longer the value. */
  onClear?: () => void;
  value?: Option | null;
  placeholder?: string;
  debounceMs?: number;
  id?: string;
  disabled?: boolean;
  'aria-label'?: string;
  'aria-invalid'?: boolean;
  'aria-describedby'?: string;
}

export function AsyncSelect({ loadOptions, onChange, onClear, value, placeholder = 'Search...', debounceMs = 250, id, disabled, ...aria }: Props) {
  const uid = useId();
  const listId = `${uid}-list`;
  const [text, setText] = useState(value?.label ?? '');
  const [open, setOpen] = useState(false);
  const [options, setOptions] = useState<Option[]>([]);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(-1);
  const reqId = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const loadRef = useRef(loadOptions);
  useEffect(() => { loadRef.current = loadOptions; });
  // A chosen option fills the box; clearing the value (e.g. when the user edits the text) must not wipe what is being typed.
  useEffect(() => { if (value) setText(value.label); }, [value]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const search = (q: string, delay: number) => {
    clearTimeout(timer.current);
    const mine = ++reqId.current;
    setLoading(true);
    timer.current = setTimeout(() => {
      loadRef.current(q).then(
        (res) => { if (mine === reqId.current) { setOptions(res); setActive(res.length ? 0 : -1); setLoading(false); } },
        () => { if (mine === reqId.current) { setOptions([]); setLoading(false); } },
      );
    }, delay);
  };

  const openList = () => {
    if (open || disabled) return;
    setOpen(true);
    search('', 0);
  };

  const select = (o: Option) => {
    reqId.current++;
    clearTimeout(timer.current);
    setText(o.label);
    setOpen(false);
    setLoading(false);
    onChange(o);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) { openList(); return; }
      if (!options.length) return;
      const d = e.key === 'ArrowDown' ? 1 : -1;
      setActive((a) => (a + d + options.length) % options.length);
    } else if (e.key === 'Enter' && open && active >= 0 && options[active]) {
      e.preventDefault();
      select(options[active]);
    } else if (e.key === 'Escape' && open) {
      e.stopPropagation();
      reqId.current++;
      setOpen(false);
    }
  };

  const activeId = open && active >= 0 ? `${uid}-opt-${active}` : undefined;

  return (
    <div className="async-select">
      <input
        id={id}
        role="combobox"
        type="text"
        autoComplete="off"
        className="control"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-autocomplete="list"
        aria-activedescendant={activeId}
        aria-busy={loading || undefined}
        placeholder={placeholder}
        disabled={disabled}
        value={text}
        onFocus={openList}
        onClick={openList}
        onBlur={() => { setOpen(false); reqId.current++; }}
        onChange={(e) => { setText(e.target.value); setOpen(true); onClear?.(); search(e.target.value, debounceMs); }}
        onKeyDown={onKeyDown}
        {...aria}
      />
      {open && (
        <ul id={listId} role="listbox" className="async-select__list">
          {options.map((o, i) => (
            <li
              key={o.value}
              id={`${uid}-opt-${i}`}
              role="option"
              aria-selected={i === active}
              className={`async-select__opt${i === active ? ' is-active' : ''}`}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => select(o)}
              onMouseEnter={() => setActive(i)}
            >
              {o.label}
            </li>
          ))}
          {!loading && options.length === 0 && <li role="presentation" className="async-select__msg">No results</li>}
          {loading && options.length === 0 && <li role="presentation" className="async-select__msg">Loading...</li>}
        </ul>
      )}
    </div>
  );
}
