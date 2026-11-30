import { useCallback, useEffect, useRef, useState } from 'react';
import { customersApi } from '../../../api/customers';
import { searchCustomers } from '../../../api/lookup';
import type { Customer } from '../../../types/masters';

/**
 * search_reg.php replacement: as a client name is typed, GET /lookup/customers?q= fills the shared datalist
 * (debounced); when the text equals a customer name exactly, that customer is loaded (GET /members/:id) and
 * handed to `onMatch` so the form can copy phones / address. Only the latest keystroke's result is used.
 */
export function useCustomerSuggest(debounceMs = 250) {
  const [names, setNames] = useState<string[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const seq = useRef(0);

  useEffect(() => () => { clearTimeout(timer.current); seq.current += 1; }, []);

  const lookup = useCallback((text: string, onMatch: (c: Customer) => void) => {
    clearTimeout(timer.current);
    const run = ++seq.current;
    const q = text.trim();
    if (!q) { setNames([]); return; }
    timer.current = setTimeout(() => {
      void (async () => {
        try {
          const options = await searchCustomers(q);
          if (run !== seq.current) return;
          setNames([...new Set(options.map((o) => o.label))]);
          const hit = options.find((o) => o.label === text);
          if (!hit) return;
          const customer = await customersApi.get(Number(hit.value));
          if (run === seq.current) onMatch(customer);
        } catch {
          // Suggestions are a convenience: a failed lookup leaves the typed text as it is.
        }
      })();
    }, debounceMs);
  }, [debounceMs]);

  return { names, lookup };
}
