import type { SmsLog, SmsNumber, SmsParcelContact, SmsSendResult, SmsType } from '../types/sms';
import { apiGet, apiPost, type Paged } from './http';
import { num, str, type Raw } from './crud';

export type SmsTarget = number | 'all' | 'specific';
export interface SendInput { target: SmsTarget; message: string; parcelIds?: number[] }

const TYPES: SmsType[] = ['all', 'group', 'specific'];

export const toSmsLog = (raw: unknown): SmsLog => {
  const r = raw as Raw;
  const type = TYPES.find((t) => t === r.type) ?? 'all';
  return {
    id: num(r.id), fromPhone: str(r.fromPhone), toPhone: str(r.toPhone),
    groupId: r.groupId === null || r.groupId === undefined ? null : num(r.groupId), groupName: str(r.groupName),
    parcelId: r.parcelId === null || r.parcelId === undefined ? null : num(r.parcelId),
    sms: str(r.sms), date: str(r.date), type,
  };
};

const toContact = (raw: unknown): SmsParcelContact => {
  const r = raw as Raw;
  return {
    id: num(r.id), consignorName: str(r.consignorName), consignorPhone: str(r.consignorPhone),
    consigneeName: str(r.consigneeName), consigneePhone: str(r.consigneePhone),
  };
};

export interface ContactQuery { page: number; limit: number; search?: string }

/** sent_sms log + sending: /api/sms. The server writes one row per recipient and calls the gateway only when enabled. */
export const smsApi = {
  /** POST /sms/send. Rejects (422) when there is nobody to send to. */
  send: async ({ target, message, parcelIds }: SendInput): Promise<SmsSendResult> => {
    const r = await apiPost<Raw>('/sms/send', target === 'specific' ? { target, message, parcelIds: parcelIds ?? [] } : { target, message });
    return { sent: num(r.sent), delivered: num(r.delivered), failed: num(r.failed), gatewayEnabled: r.gatewayEnabled === true };
  },
  /** GET /sms (?type), oldest first like the PHP lists. */
  list: async (type?: SmsType): Promise<SmsLog[]> => (await apiGet<unknown[]>('/sms', type ? { type } : undefined)).map(toSmsLog),
  /** From / To phones of one send: GET /sms/numbers?type&date. */
  numbers: async (type: 'all' | 'specific', date: string): Promise<SmsNumber[]> =>
    (await apiGet<unknown[]>('/sms/numbers', { type, date })).map((x) => {
      const r = x as Raw;
      return { fromPhone: str(r.fromPhone), toPhone: str(r.toPhone) };
    }),
  /**
   * Parcels for "Select Specific Customer" (newest first, paged + searched on the server: the parcel table has
   * ~89k rows, so the PHP "list every parcel" is not reproduced).
   */
  parcelContacts: async ({ page, limit, search }: ContactQuery): Promise<{ rows: SmsParcelContact[]; total: number }> => {
    const params: Record<string, string | number> = { page, limit, sort: 'id', dir: 'desc' };
    if (search?.trim()) params.search = search.trim();
    const p = await apiGet<Paged<unknown>>('/parcels', params);
    return { rows: p.rows.map(toContact), total: num(p.total) };
  },
};
