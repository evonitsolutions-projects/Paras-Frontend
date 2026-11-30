import type { Advance, AdvanceInput } from '../types/hr';
import { apiGet, apiPost } from './http';
import { num, str, type Raw } from './crud';

export const toAdvance = (raw: unknown): Advance => {
  const r = raw as Raw;
  return {
    id: num(r.id), employeeId: num(r.employeeId), employeeName: str(r.employeeName), amount: num(r.amount),
    purpose: str(r.purpose), date: str(r.date), status: num(r.status) === 1 ? 1 : 0,
  };
};

/** Table advance_salry: /api/advances. */
export const advanceApi = {
  /** GET /advances (?status 0 = not returned, 1 = returned). */
  list: async (status?: 0 | 1): Promise<Advance[]> =>
    (await apiGet<unknown[]>('/advances', status === undefined ? undefined : { status })).map(toAdvance),
  /** add_advance_pay.php: POST /advances; the server dates it today and marks it not returned. */
  give: async (input: AdvanceInput): Promise<Advance> => toAdvance(await apiPost<unknown>('/advances', input)),
  /** "Accept Advance Money": like the PHP, flips ALL of the employee's advances to returned. */
  markReturned: async (employeeId: number): Promise<void> => { await apiPost(`/advances/employees/${employeeId}/accept`); },
};
