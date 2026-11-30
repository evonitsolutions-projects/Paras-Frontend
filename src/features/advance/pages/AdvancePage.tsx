import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../../../components/PageHeader';
import { Card } from '../../../components/Card';
import { Spinner } from '../../../components/Spinner';
import { advanceApi } from '../../../api/advance';
import { errorMessage } from '../../../api/http';
import type { Advance } from '../../../types/hr';
import { notify } from '../../../utils/notify';
import '../../hr/components/hr.css';

type Tab = 'pending' | 'returned';

/** view_advance_payment_request: advances not yet returned (with Accept Advance Money) and returned ones. */
export function AdvancePage() {
  const [tab, setTab] = useState<Tab>('pending');
  const [advances, setAdvances] = useState<Advance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [accepting, setAccepting] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setAdvances(await advanceApi.list());
      setError('');
    } catch (e) {
      const m = errorMessage(e, 'Could not load advances');
      setError(m);
      notify.error(m);
    } finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const accept = async (employeeId: number) => {
    if (accepting !== null) return;
    setAccepting(employeeId);
    try {
      await advanceApi.markReturned(employeeId);
      notify.success('Money Returned..');
      await load();
    } catch (e) {
      notify.error(errorMessage(e, 'Could not accept the advance'));
    } finally { setAccepting(null); }
  };

  const pending = tab === 'pending';
  const rows = advances.filter((a) => (pending ? a.status === 0 : a.status === 1));

  return (
    <>
      <PageHeader title="Advance Payment List" actions={<Link to="/salary/advance/new" className="btn btn--primary">Give Advance Money</Link>} />
      <Card>
        <div className="hr-tabs" role="tablist">
          <button type="button" role="tab" id="adv-tab-pending" aria-selected={pending} aria-controls="adv-panel" className="hr-tab--danger" onClick={() => setTab('pending')}>Not Returned Advance Payment List</button>
          <button type="button" role="tab" id="adv-tab-returned" aria-selected={!pending} aria-controls="adv-panel" className="hr-tab--success" onClick={() => setTab('returned')}>Returned Advance Payment List</button>
        </div>
        <div id="adv-panel" role="tabpanel" aria-labelledby={pending ? 'adv-tab-pending' : 'adv-tab-returned'} className="table-wrap" aria-busy={loading || undefined}>
          <table className="table">
            <thead>
              <tr><th colSpan={pending ? 6 : 5} scope="colgroup" className="hr-center">Employee Details</th></tr>
              <tr>
                <th scope="col">Emp No.</th><th scope="col">Name</th><th scope="col" className="num">Adv. Amount Taken</th><th scope="col">Purpose</th><th scope="col">Date</th>
                {pending && <th scope="col">Action</th>}
              </tr>
            </thead>
            <tbody>
              {loading && advances.length === 0 && <tr><td colSpan={pending ? 6 : 5}><Spinner label="Loading advances" /></td></tr>}
              {!loading && error && (
                <tr><td colSpan={pending ? 6 : 5} role="alert">{error} <button type="button" className="btn btn--sm" onClick={() => void load()}>Retry</button></td></tr>
              )}
              {rows.map((a) => (
                <tr key={a.id}>
                  <td>{a.employeeId}</td>
                  <td>{a.employeeName.trim() || '-'}</td>
                  <td className="num">{a.amount}</td>
                  <td>{a.purpose}</td>
                  <td className="nowrap">{a.date}</td>
                  {pending && <td><button type="button" className="btn btn--sm btn--primary" disabled={accepting !== null} onClick={() => void accept(a.employeeId)}>Accept Advance Money</button></td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
