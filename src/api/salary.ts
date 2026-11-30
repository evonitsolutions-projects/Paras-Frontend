import type { SalaryInput, SalaryPreview, SalaryRecord } from '../types/hr';
import { apiGet, apiPost, isApiError } from './http';
import { num, str, type Raw } from './crud';

export const toSalaryRecord = (raw: unknown): SalaryRecord => {
  const r = raw as Raw;
  return {
    id: num(r.id), employeeId: num(r.employeeId), employeeName: str(r.employeeName), from: str(r.from), to: str(r.to),
    total: num(r.total), givenDate: str(r.givenDate), status: 'Paid',
  };
};

export const toSalaryPreview = (raw: unknown): SalaryPreview => {
  const r = raw as Raw;
  return {
    employeeId: num(r.employeeId), name: str(r.name), department: str(r.department), position: str(r.position),
    from: str(r.from), to: str(r.to), status: r.status === 'Paid' ? 'Paid' : 'Not Paid',
    perDay: num(r.perDay), present: num(r.present), absent: num(r.absent),
    presentAmount: num(r.presentAmount), absentAmount: num(r.absentAmount), advance: num(r.advance), total: num(r.total),
  };
};

const NO_ATTENDANCE = /no attendance/i;

/** Table salary_details: /api/salary. The backend computes every amount (PHP formula); the client never does. */
export const salaryApi = {
  /**
   * add_salary "Get Salary": GET /salary/calculate. Resolves to null when the employee has no attendance in the
   * range (the PHP showed nothing); other errors reject.
   */
  calculate: async (employeeId: number, from: string, to: string): Promise<SalaryPreview | null> => {
    try {
      return toSalaryPreview(await apiGet<unknown>('/salary/calculate', { employeeId, from, to }));
    } catch (e) {
      if (isApiError(e, 404) && NO_ATTENDANCE.test(e.message)) return null;
      throw e;
    }
  },
  /** "Give Salary": POST /salary; the server recomputes the total and refuses (409) a period already paid. */
  give: async (input: SalaryInput): Promise<SalaryRecord> => toSalaryRecord(await apiPost<unknown>('/salary', input)),
  /** view_salary_details: GET /salary (?from&to on the given date), newest first. */
  list: async (from?: string, to?: string): Promise<SalaryRecord[]> => {
    const params: Record<string, string> = {};
    if (from) params.from = from;
    if (to) params.to = to;
    return (await apiGet<unknown[]>('/salary', params)).map(toSalaryRecord);
  },
};
