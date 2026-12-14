import { useCallback, useEffect, useRef, useState } from 'react';
import { customersApi } from '../../../api/customers';
import { searchCustomers } from '../../../api/lookup';
import type { Customer } from '../../../types/masters';

/** add_parcel.php's datalist: SELECT DISTINCT cust_name FROM add_customer ORDER BY id ASC. */
const allNames = (rows: Customer[]) => [...new Set([...rows].sort((a, b) => a.id - b.id).map((c) => c.name).filter(Boolean))];

/**
 * search_reg.php replacement. The shared datalist holds every member name from the start (like the legacy page,
 * so suggestions show before a full name is typed); `reload()` re-reads it (after a member is added).
 * As a client name is typed, GET /lookup/customers?q= (debounced) finds it by name or phone; when the text equals
 * a customer name exactly, that customer is loaded (GET /members/:id) and handed to `onMatch` so the form can copy
 * phones / address. Only the latest keystroke's result is used.
 */
export function useCustomerSuggest(debounceMs = 250) {
  const [names, setNames] = useState<string[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const seq = useRef(0);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; clearTimeout(timer.current); seq.current += 1; };
  }, []);

  const reload = useCallback(async () => {
    try {
      const rows = await customersApi.list();
      if (alive.current) setNames(allNames(rows));
    } catch {
      // Suggestions are a convenience: without them the name can still be typed.
    }
  }, []);

  useEffect(() => { void reload(); }, [reload]);

  const lookup = useCallback((text: string, onMatch: (c: Customer) => void) => {
    clearTimeout(timer.current);
    const run = ++seq.current;
    const q = text.trim();
    if (!q) return;
    timer.current = setTimeout(() => {
      void (async () => {
        try {
          const options = await searchCustomers(q);
          if (run !== seq.current) return;
          // Keep the full list; add any match the list does not have yet (e.g. added elsewhere meanwhile).
          setNames((cur) => [...new Set([...cur, ...options.map((o) => o.label)])]);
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

  return { names, lookup, reload };
}
