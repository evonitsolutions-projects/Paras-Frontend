import type { Department, DepartmentInput } from '../types/masters';
import { crudApi, num, str, type Raw } from './crud';

const toDepartment = (raw: unknown): Department => ({ id: num((raw as Raw).id), name: str((raw as Raw).name) });

/** Table department: /api/departments (no GET /:id route, so get() reads the list). Delete is 409 while employees use it. */
export const departmentsApi = crudApi<Department, DepartmentInput>('/departments', { map: toDepartment, getVia: 'list', entity: 'Department' });
