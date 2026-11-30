import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../../../components/PageHeader';
import { Card } from '../../../components/Card';
import { Spinner } from '../../../components/Spinner';
import { smsApi } from '../../../api/sms';
import { errorMessage } from '../../../api/http';
import type { SmsLog } from '../../../types/sms';
import { notify } from '../../../utils/notify';
import '../../hr/components/hr.css';

type Tab = 'all' | 'group' | 'specific';
const TABS: { id: Tab; label: string }[] = [
  { id: 'all', label: 'All SMS' },
  { id: 'group', label: 'Group SMS' },
  { id: 'specific', label: 'Individual SMS' },
];

/** One row per send: sends log one row per recipient, all with the same timestamp. */
function onePerSend(rows: SmsLog[]): SmsLog[] {
  const seen = new Set<string>();
  return rows.filter((r) => {
    const key = `${r.date}|${r.groupId ?? ''}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** sent_message: the sent_sms log in three tabs. */
export function SmsSentPage() {
  const [tab, setTab] = useState<Tab>('all');
  const [log, setLog] = useState<SmsLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tick, setTick] = useState(0);
  const retry = useCallback(() => setTick((n) => n + 1), []);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError('');
    smsApi.list().then(
      (l) => { if (alive) setLog(l); },
      (e: unknown) => {
        if (!alive) return;
        const m = errorMessage(e, 'Could not load sent messages');
        setError(m);
        notify.error(m);
      },
    ).finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [tick]);

  const rows = onePerSend(log.filter((r) => r.type === tab));
  const numbersLink = (r: SmsLog) => `/sms/sent/${tab === 'all' ? 'all' : 'individual'}?date=${encodeURIComponent(r.date)}`;

  return (
    <>
      <PageHeader title="Sent Messages" />
      <Card>
        <div className="hr-tabs" role="tablist">
          {TABS.map((t) => (
            <button key={t.id} type="button" role="tab" id={`sms-tab-${t.id}`} aria-selected={tab === t.id} aria-controls="sms-panel" onClick={() => setTab(t.id)}>{t.label}</button>
          ))}
        </div>
        <div id="sms-panel" role="tabpanel" aria-labelledby={`sms-tab-${tab}`} className="table-wrap" aria-busy={loading || undefined}>
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Date</th>
                {tab === 'group' && <th scope="col">Group Name</th>}
                <th scope="col">SMS</th>
                {tab !== 'group' && <th scope="col">Action</th>}
              </tr>
            </thead>
            <tbody>
              {loading && log.length === 0 && <tr><td colSpan={3}><Spinner label="Loading messages" /></td></tr>}
              {!loading && error && <tr><td colSpan={3} role="alert">{error} <button type="button" className="btn btn--sm" onClick={retry}>Retry</button></td></tr>}
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>{r.date}</td>
                  {tab === 'group' && <td>{r.groupName || '-'}</td>}
                  <td>{r.sms}</td>
                  {tab !== 'group' && <td><Link className="btn btn--sm btn--primary" to={numbersLink(r)}>View Numbers</Link></td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
