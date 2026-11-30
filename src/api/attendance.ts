import type { AttendanceRecord, AttendanceStatus, AttendanceSummary, EmployeeAttendance } from '../types/hr';
import { apiGet, apiPost, isApiError } from './http';
import { num, str, type Raw } from './crud';

const status = (v: unknown): AttendanceStatus => (num(v) === 0 ? 0 : 1);

const toRecord = (raw: unknown): AttendanceRecord => {
  const r = raw as Raw;
  return { id: num(r.id), employeeId: num(r.employeeId), date: str(r.date), status: status(r.status) };
};

export const toSummary = (raw: unknown): AttendanceSummary => {
  const r = raw as Raw;
  return {
    from: str(r.from), to: str(r.to),
    rows: ((r.rows as unknown[] | undefined) ?? []).map((x) => {
      const o = x as Raw;
      return { employeeId: num(o.employeeId), name: str(o.name), present: num(o.present), absent: num(o.absent) };
    }),
  };
};

export const toEmployeeAttendance = (raw: unknown): EmployeeAttendance => {
  const r = raw as Raw;
  const e = (r.employee ?? {}) as Raw;
  return {
    employee: { id: num(e.id), name: str(e.name) },
    from: str(r.from), to: str(r.to),
    records: ((r.records as unknown[] | undefined) ?? []).map(toRecord),
    present: num(r.present), absent: num(r.absent),
  };
};

const range = (from?: string, to?: string) => {
  const p: Record<string, string> = {};
  if (from) p.from = from;
  if (to) p.to = to;
  return p;
};

/** Table add_attendance: /api/attendance. Only the server's today can be marked. */
export const attendanceApi = {
  /**
   * add_attendance.php: POST /attendance { entries }. Nothing is saved when ANY row already exists for today
   * (409) -> 'exists'; otherwise one row per entry -> 'added'.
   */
  addToday: async (entries: { employeeId: number; status: AttendanceStatus }[]): Promise<'exists' | 'added'> => {
    try {
      await apiPost('/attendance', { entries });
      return 'added';
    } catch (e) {
      if (isApiError(e, 409)) return 'exists';
      throw e;
    }
  },
  /** view_attendance: GET /attendance/summary (per employee counts; the server defaults to month start..today). */
  summary: async (from?: string, to?: string): Promise<AttendanceSummary> => toSummary(await apiGet<unknown>('/attendance/summary', range(from, to))),
  /** view_emp_attendence: GET /attendance/employee/:id. */
  forEmployee: async (employeeId: number, from?: string, to?: string): Promise<EmployeeAttendance> =>
    toEmployeeAttendance(await apiGet<unknown>(`/attendance/employee/${employeeId}`, range(from, to))),
};
