import { employeeName, employeesApi, toEmployee } from '../../src/api/employees';
import type { EmployeeInput } from '../../src/types/hr';
import { api } from '../helpers/mockApi';
import { EMPLOYEES, formFields } from '../fixtures/hr';

const input: EmployeeInput = {
  fname: 'New', lname: 'Hand', address: 'Surat', email: 'new@example.com', dob: '1990-01-02', contactNumber: '9000000001',
  joinDate: '2026-11-01', monthlySalary: 15000, departmentId: 1, positionId: 1,
};

describe('toEmployee / employeeName', () => {
  it('maps the backend row (numbers from strings, null to empty) and never carries a password', () => {
    const e = toEmployee({ ...EMPLOYEES[0], monthlySalary: '15100', departmentId: '1', pan: null, password: 'x' });
    expect(e).toEqual({ ...EMPLOYEES[0], monthlySalary: 15100, pan: '' });
    expect(e).not.toHaveProperty('password');
  });
  it('joins first and last name, trimming the stray spaces of the legacy data', () => {
    expect(employeeName({ fname: 'CHANBASAPPA ', lname: 'MOOKNAVAR' })).toBe('CHANBASAPPA MOOKNAVAR');
  });
});

describe('employeesApi (/employees)', () => {
  it('list -> GET /employees with only the given joining-date bounds', async () => {
    api.get('/employees', EMPLOYEES);
    expect(await employeesApi.list()).toEqual(EMPLOYEES);
    expect(api.last('get', '/employees')?.params).toEqual({});
    await employeesApi.list({ from: '2019-01-01', to: '2019-12-31' });
    expect(api.last('get', '/employees')?.params).toEqual({ from: '2019-01-01', to: '2019-12-31' });
  });

  it('create -> multipart POST with the fields and the chosen PAN / licence files', async () => {
    api.post('/employees', { ...input, id: 9, pan: 'u.pdf' }, 201);
    const e = await employeesApi.create(input, { pan: new File(['x'], 'pan.pdf', { type: 'application/pdf' }) });
    expect(e).toMatchObject({ id: 9, pan: 'u.pdf', licence: '' });
    const body = api.last('post', '/employees')!.body;
    expect(body).toBeInstanceOf(FormData);
    expect(formFields(body)).toEqual({
      fname: 'New', lname: 'Hand', address: 'Surat', email: 'new@example.com', dob: '1990-01-02', contactNumber: '9000000001',
      joinDate: '2026-11-01', monthlySalary: '15000', departmentId: '1', positionId: '1', pan: 'file:pan.pdf',
    });
  });

  it('update -> JSON PUT (no files: the stored documents are kept); get and remove', async () => {
    api.put('/employees/3', { ...EMPLOYEES[2], fname: 'Renamed' });
    api.get('/employees/3', EMPLOYEES[2]);
    api.delete('/employees/3');
    expect((await employeesApi.update(3, { ...input, fname: 'Renamed' })).fname).toBe('Renamed');
    expect(api.last('put', '/employees/3')?.body).toEqual({ ...input, fname: 'Renamed' });
    expect((await employeesApi.get(3)).fname).toBe('Imran');
    await employeesApi.remove(3);
    expect(api.calls('delete', '/employees/3')).toHaveLength(1);
  });

  it('surfaces backend errors (unknown department, not found)', async () => {
    api.fail('post', '/employees', 422, 'Validation failed', [{ path: 'departmentId', message: 'Department not found' }]);
    await expect(employeesApi.create({ ...input, departmentId: 999 })).rejects.toThrow('departmentId: Department not found');
    api.fail('get', '/employees/99', 404, 'Employee not found');
    await expect(employeesApi.get(99)).rejects.toThrow('Employee not found');
  });

  it('documentUrl points at the authed document route', () => {
    expect(employeesApi.documentUrl(1, 'licence')).toMatch(/\/employees\/1\/documents\/licence$/);
  });
});
