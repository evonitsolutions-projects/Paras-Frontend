import { useEffect, useState, type FormEvent } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { PageHeader } from '../../../components/PageHeader';
import { Card } from '../../../components/Card';
import { FormField, Select, Textarea } from '../../../components/FormField';
import { Spinner } from '../../../components/Spinner';
import { useServerTable } from '../../../components/DataTable';
import { groupsApi } from '../../../api/groups';
import { smsApi, type SmsTarget } from '../../../api/sms';
import { errorMessage } from '../../../api/http';
import type { Group } from '../../../types/masters';
import { notify } from '../../../utils/notify';
import { useSubmitting } from '../../masters/components';
import '../../hr/components/hr.css';

const toTarget = (v: string): SmsTarget => (v === 'all' || v === 'specific' ? v : Number(v));
const PAGE_SIZE = 25;

/**
 * "Select User To Send SMS": parcels (newest first) with their consignor / consignee phones. The PHP listed every
 * parcel; with ~89k rows the list is paged and searched on the server instead.
 */
function ParcelPicker({ ticked, onToggle }: { ticked: number[]; onToggle: (id: number) => void }) {
  const t = useServerTable((q) => smsApi.parcelContacts(q), { pageSize: PAGE_SIZE });
  const { page, total } = t.server;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const start = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  return (
    <div className="sms-pick">
      <div className="filter-bar sms-pick__tools">
        <label className="field">
          <span>Search:</span>
          <input type="search" className="control" aria-label="Search parcels" value={t.server.search} onChange={(e) => t.setSearch(e.target.value)} />
        </label>
        <span aria-live="polite">{`${ticked.length} selected`}</span>
      </div>
      <div className="table-wrap table-wrap--boxed" aria-busy={t.loading || undefined}>
        <table className="table">
          <thead>
            <tr><th colSpan={5} scope="colgroup" className="hr-center">Select User To Send SMS</th></tr>
            <tr><th colSpan={2} scope="colgroup" className="hr-center">Name</th><th colSpan={2} scope="colgroup" className="hr-center">Phone</th><th scope="col" className="hr-center">Action</th></tr>
            <tr className="hr-center"><th scope="col">From Name</th><th scope="col">From Phone</th><th scope="col">To Name</th><th scope="col">To Phone</th><td /></tr>
          </thead>
          <tbody>
            {t.loading && t.rows.length === 0 && <tr><td colSpan={5}><Spinner label="Loading parcels" /></td></tr>}
            {!t.loading && t.error && (
              <tr><td colSpan={5} role="alert">{t.error.message} <button type="button" className="btn btn--sm" onClick={t.reload}>Retry</button></td></tr>
            )}
            {!t.loading && !t.error && t.rows.length === 0 && <tr><td colSpan={5} className="hr-center">No matching records</td></tr>}
            {t.rows.map((p) => (
              <tr key={p.id} className="hr-center">
                <td>{p.consignorName}</td>
                <td>{p.consignorPhone}</td>
                <td>{p.consigneeName}</td>
                <td>{p.consigneePhone}</td>
                <td><input type="checkbox" aria-label={`Select parcel ${p.id}`} checked={ticked.includes(p.id)} onChange={() => onToggle(p.id)} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="sms-pick__pager">
        <span>{`Showing ${start}-${Math.min(page * PAGE_SIZE, total)} of ${total}`}</span>
        <button type="button" className="btn btn--sm btn--icon" aria-label="Previous page" disabled={page <= 1 || t.loading} onClick={() => t.server.onPageChange(page - 1)}><ChevronLeft size={16} aria-hidden="true" /></button>
        <span>{`Page ${total === 0 ? 0 : page} of ${total === 0 ? 0 : pages}`}</span>
        <button type="button" className="btn btn--sm btn--icon" aria-label="Next page" disabled={page >= pages || t.loading} onClick={() => t.server.onPageChange(page + 1)}><ChevronRight size={16} aria-hidden="true" /></button>
      </div>
    </div>
  );
}

/** send_message: pick a group / All Groups / Select Specific Customer, type the message, send (logged in sent_sms). */
export function SmsSendPage() {
  const [groups, setGroups] = useState<Group[]>([]);
  const [target, setTarget] = useState('');
  const [message, setMessage] = useState('');
  const [ticked, setTicked] = useState<number[]>([]);
  const { submitting, guard } = useSubmitting();

  useEffect(() => {
    groupsApi.list().then(setGroups, (e: unknown) => notify.error(errorMessage(e, 'Could not load the list')));
  }, []);

  const toggle = (id: number) => setTicked((t) => (t.includes(id) ? t.filter((i) => i !== id) : [...t, id]));

  const send = async () => {
    if (target === 'specific' && ticked.length === 0) {
      notify.error('Select at least one customer');
      return;
    }
    try {
      await smsApi.send({ target: toTarget(target), message: message.trim(), parcelIds: ticked });
    } catch (err) {
      notify.error(errorMessage(err, 'Could not send message'));
      return;
    }
    notify.success('SMS Sent..');
    setTarget('');
    setMessage('');
    setTicked([]);
  };

  const submit = (e: FormEvent) => { e.preventDefault(); void guard(send); };

  return (
    <>
      <PageHeader title="Send Message" />
      <Card>
        <p className="form-section__title card__title--caps">SELECT GROUP TO SEND MESSAGE</p>
        <form onSubmit={submit} aria-label="Send Message" className="form-grid form-grid--2 hr-form--narrow">
          <Select aria-label="Select Group" required value={target} onChange={(e) => setTarget(e.target.value)}>
            <option value="" disabled>{'Select Group '}</option>
            {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
            <option value="all">All Groups</option>
            <option value="specific">Select Specific Customer</option>
          </Select>
          <FormField label="Type Message" required className="span-12">
            <Textarea rows={2} maxLength={300} placeholder="Enter Message" value={message} onChange={(e) => setMessage(e.target.value)} />
          </FormField>
          <div className="form-actions span-12"><button type="submit" className="btn btn--primary" disabled={submitting}>Send Message</button></div>
        </form>
        {target === 'specific' && <ParcelPicker ticked={ticked} onToggle={toggle} />}
      </Card>
    </>
  );
}
