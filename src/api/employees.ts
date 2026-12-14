import type { Employee, EmployeeDocKey, EmployeeFiles, EmployeeInput } from '../types/hr';
import { apiDelete, apiGet, apiPut, http } from './http';
import { num, str, type Raw } from './crud';
import { downloadFile, fileUrl, toFormData } from './files';

const toLogin = (raw: unknown): Employee['login'] => {
  if (!raw) return null;
  const l = raw as Raw;
  return { username: str(l.username), role: str(l.role) as NonNullable<Employee['login']>['role'] };
};

export const toEmployee = (raw: unknown): Employee => {
  const r = raw as Raw;
  return {
    id: num(r.id), fname: str(r.fname), lname: str(r.lname), address: str(r.address), email: str(r.email), dob: str(r.dob),
    contactNumber: str(r.contactNumber), joinDate: str(r.joinDate), monthlySalary: num(r.monthlySalary),
    departmentId: num(r.departmentId), positionId: num(r.positionId), pan: str(r.pan), licence: str(r.licence),
    username: str(r.username), login: toLogin(r.login), departmentName: str(r.departmentName), positionName: str(r.positionName),
  };
};

/** "First Last" as the legacy lists print it (the stored names may carry stray spaces). */
export const employeeName = (e: Pick<Employee, 'fname' | 'lname'>): string => `${e.fname.trim()} ${e.lname.trim()}`;

export interface EmployeeFilter { from?: string; to?: string }

/**
 * Table employee: /api/employees. The legacy password column is never sent. Delete cascades (attendance, salary
 * details, advances) on the server.
 */
export const employeesApi = {
  /** GET /employees (?from&to on the joining date; blank bounds are left out). */
  list: async (filter: EmployeeFilter = {}): Promise<Employee[]> => {
    const params: Record<string, string> = {};
    if (filter.from) params.from = filter.from;
    if (filter.to) params.to = filter.to;
    return (await apiGet<unknown[]>('/employees', params)).map(toEmployee);
  },
  get: async (id: number): Promise<Employee> => toEmployee(await apiGet<unknown>(`/employees/${id}`)),
  /** POST /employees as multipart (PAN / licence files are optional). */
  create: async (input: EmployeeInput, files: EmployeeFiles = {}): Promise<Employee> =>
    toEmployee((await http.post<unknown>('/employees', toFormData({ ...input }, files))).data),
  /** PUT /employees/:id (JSON; update_emp has no file inputs, so stored documents are kept). */
  update: async (id: number, input: EmployeeInput): Promise<Employee> => toEmployee(await apiPut<unknown>(`/employees/${id}`, input)),
  remove: (id: number): Promise<void> => apiDelete(`/employees/${id}`),
  /** Authed download of the PAN / licence file (GET /employees/:id/documents/:doc). */
  download: (id: number, doc: EmployeeDocKey): Promise<void> => downloadFile(`/employees/${id}/documents/${doc}`, doc),
  /** URL of that route (link href). */
  documentUrl: (id: number, doc: EmployeeDocKey): string => fileUrl(`/employees/${id}/documents/${doc}`),
};
