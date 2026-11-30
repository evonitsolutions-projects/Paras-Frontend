import { useCallback, useRef, useState } from 'react';

/**
 * Guards a form submit against double submission and exposes `submitting` for the button's `disabled`.
 *   const { submitting, guard } = useSubmitting();
 *   <form onSubmit={(e) => { e.preventDefault(); void guard(() => save(e.currentTarget)); }}>
 */
export function useSubmitting() {
  const [submitting, setSubmitting] = useState(false);
  const busy = useRef(false);
  const guard = useCallback(async (fn: () => Promise<void>) => {
    if (busy.current) return;
    busy.current = true;
    setSubmitting(true);
    try { await fn(); } finally { busy.current = false; setSubmitting(false); }
  }, []);
  return { submitting, guard };
}
