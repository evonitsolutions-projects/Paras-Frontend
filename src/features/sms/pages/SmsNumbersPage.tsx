import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { PageHeader } from '../../../components/PageHeader';
import { Card } from '../../../components/Card';
import { Spinner } from '../../../components/Spinner';
import { smsApi } from '../../../api/sms';
import { errorMessage } from '../../../api/http';
import type { SmsNumber, SmsType } from '../../../types/sms';
import { notify } from '../../../utils/notify';
import '../../hr/components/hr.css';

/** sent_all_sms_no (type "all") and sent_sms_to_individual (type "specific"): the From / To phones of one send. */
export function SmsNumbersPage({ type }: { type: Extract<SmsType, 'all' | 'specific'> }) {
  const date = useSearchParams()[0].get('date') ?? '';
  const [rows, setRows] = useState<SmsNumber[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tick, setTick] = useState(0);
  const retry = useCallback(() => setTick((n) => n + 1), []);

  useEffect(() => {
    let alive = true;
    setError('');
    // Only reachable with ?date from Sent Messages; a bare URL has no send to show, so do not ask the server.
    if (!date) { setRows([]); setLoading(false); return; }
    setLoading(true);
    smsApi.numbers(type, date).then(
      (r) => { if (alive) setRows(r); },
      (e: unknown) => {
        if (!alive) return;
        const m = errorMessage(e, 'Could not load sent messages');
        setRows([]);
        setError(m);
        notify.error(m);
      },
    ).finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [type, date, tick]);

  return (
    <>
      <PageHeader title={type === 'all' ? 'All SMS Numbers' : 'Individual SMS Numbers'} actions={<Link to="/sms/sent" className="btn btn--danger btn--sm">Back</Link>} />
      <Card>
        <div className="table-wrap" aria-busy={loading || undefined}>
          <table className="table">
            <thead>
              <tr><th colSpan={2} scope="colgroup" className="hr-date">{date}</th></tr>
              <tr><th scope="col">From Phone</th><th scope="col">To Phone</th></tr>
            </thead>
            <tbody>
              {loading && rows.length === 0 && <tr><td colSpan={2}><Spinner label="Loading numbers" /></td></tr>}
              {!loading && error && <tr><td colSpan={2} role="alert">{error} <button type="button" className="btn btn--sm" onClick={retry}>Retry</button></td></tr>}
              {rows.map((r, i) => <tr key={`${i}-${r.toPhone}`}><td>{r.fromPhone}</td><td>{r.toPhone}</td></tr>)}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
