import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { todayYmd } from '../../../utils/dates';

/** from / to of a drill-down page (query string, today when missing). */
export function useRangeParams(): { from: string; to: string } {
  const [params] = useSearchParams();
  const today = todayYmd();
  return { from: params.get('from') || today, to: params.get('to') || today };
}

/** Print dialog once the page content is ready (the legacy *_print pages call print() on load). */
export function useAutoPrint(ready: boolean): void {
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!ready || done) return;
    setDone(true);
    window.print();
  }, [ready, done]);
}
