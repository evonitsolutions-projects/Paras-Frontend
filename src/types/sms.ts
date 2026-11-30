/** sent_sms.type: whole-audience send, one group, or ticked parcels. */
export type SmsType = 'all' | 'group' | 'specific';

/** One `sent_sms` row. `date` is the server "YYYY-MM-DD HH:mm:ss" timestamp shared by every row of one send. */
export interface SmsLog {
  id: number;
  fromPhone: string;
  toPhone: string;
  groupId: number | null;
  /** Name of the group (group sends; '' otherwise). */
  groupName: string;
  parcelId: number | null;
  sms: string;
  date: string;
  type: SmsType;
}

/** POST /sms/send result. The gateway is off unless configured on the server; the log row is written either way. */
export interface SmsSendResult { sent: number; delivered: number; failed: number; gatewayEnabled: boolean }

/** From / To phones of one send (sent_all_sms_no, sent_sms_to_individual). */
export interface SmsNumber { fromPhone: string; toPhone: string }

/** A parcel offered on "Select Specific Customer". */
export interface SmsParcelContact { id: number; consignorName: string; consignorPhone: string; consigneeName: string; consigneePhone: string }
