/** Legacy `employee` row. `pan` and `licence` are stored file names ('' = none), downloaded through the API. */
/** Employee roles that can have an app login. */
export type LoginRole = 'trip_assigner' | 'driver' | 'manager';
export const LOGIN_ROLE_LABELS: Record<LoginRole, string> = { trip_assigner: 'Trip Sheet Assigner', driver: 'Driver', manager: 'Manager' };

export interface Employee {
  id: number;
  fname: string;
  lname: string;
  address: string;
  email: string;
  /** ISO date, YYYY-MM-DD. */
  dob: string;
  contactNumber: string;
  /** ISO date, YYYY-MM-DD. */
  joinDate: string;
  monthlySalary: number;
  departmentId: number;
  positionId: number;
  pan: string;
  licence: string;
  /** Legacy column; no page ever sets it. The legacy `password` column is deliberately not carried over. */
  username: string;
  /** null when the employee cannot sign in. The password is never sent to the browser. */
  login: { username: string; role: LoginRole } | null;
  /** Joined names sent by the API ('' when the department / position is missing). */
  departmentName: string;
  positionName: string;
}
export type EmployeeInput = Omit<Employee, 'id' | 'pan' | 'licence' | 'username' | 'login' | 'departmentName' | 'positionName'> & {
  /** App login. Left out = unchanged; loginRole '' removes it; a blank password keeps the current one. */
  loginRole?: LoginRole | '';
  loginUsername?: string;
  loginPassword?: string;
};
export type EmployeeDocKey = 'pan' | 'licence';
/** PAN / licence files chosen on the add form. */
export type EmployeeFiles = Partial<Record<EmployeeDocKey, File>>;

/** add_attendance.status: 1 = Present, 0 = Absent. */
export type AttendanceStatus = 1 | 0;

/** One `add_attendance` row (one per employee per day). */
export interface AttendanceRecord { id: number; employeeId: number; date: string; status: AttendanceStatus }

/** view_attendance row: present / absent counts of one employee inside the range. */
export interface AttendanceSummaryRow { employeeId: number; name: string; present: number; absent: number }
export interface AttendanceSummary { from: string; to: string; rows: AttendanceSummaryRow[] }

/** view_emp_attendence: one employee's rows in the range plus the counts. */
export interface EmployeeAttendance {
  employee: { id: number; name: string };
  from: string;
  to: string;
  records: AttendanceRecord[];
  present: number;
  absent: number;
}

/** advance_salry.status: 0 = not returned, 1 = returned. */
export interface Advance {
  id: number;
  employeeId: number;
  employeeName: string;
  amount: number;
  purpose: string;
  date: string;
  status: 0 | 1;
}
export type AdvanceInput = Pick<Advance, 'employeeId' | 'amount' | 'purpose'>;

/** One `salary_details` row. */
export interface SalaryRecord {
  id: number;
  employeeId: number;
  employeeName: string;
  from: string;
  to: string;
  total: number;
  givenDate: string;
  status: 'Paid';
}
/** The server recomputes the total (PHP formula); the client only names the employee and the period. */
export type SalaryInput = Pick<SalaryRecord, 'employeeId' | 'from' | 'to'>;

/**
 * add_salary "Get Salary" (GET /salary/calculate): the PHP formula computed by the backend,
 * total = present*perDay - absent*perDay - not-returned advances dated in the range.
 */
export interface SalaryPreview {
  employeeId: number;
  name: string;
  department: string;
  position: string;
  from: string;
  to: string;
  /** 'Paid' when a Paid row has its given date (not its period) inside the range. */
  status: 'Paid' | 'Not Paid';
  perDay: number;
  present: number;
  absent: number;
  presentAmount: number;
  absentAmount: number;
  advance: number;
  total: number;
}
