import { customersApi, toCustomer } from '../../src/api/customers';
import { materialsApi } from '../../src/api/materials';
import { departmentsApi } from '../../src/api/departments';
import { positionsApi, toPosition } from '../../src/api/positions';
import { dashboardApi } from '../../src/api/dashboard';
import { ApiError } from '../../src/api/http';
import { api } from '../helpers/mockApi';

const member = { id: 7, name: 'New Co', phone: '9876500000', phone1: '', email: '', landmark: 'A', city: 'Surat', state: '', pincode: '' };
const input = { name: 'New Co', phone: '9876500000', phone1: '', email: '', landmark: 'A', city: 'Surat' };

describe('customersApi (/members)', () => {
  it('GET /members and maps rows (missing strings become "", ids numbers)', async () => {
    api.get('/members', [member, { id: '8', name: 'X', phone: null, landmark: 'L' }]);
    const rows = await customersApi.list();
    expect(rows[0]).toEqual(member);
    expect(rows[1]).toEqual({ id: 8, name: 'X', phone: '', phone1: '', email: '', landmark: 'L', city: '', state: '', pincode: '' });
  });
  it('GET /members/:id, POST, PUT /:id, DELETE /:id with the input as JSON body', async () => {
    api.get('/members/7', member);
    api.post('/members', member, 201);
    api.put('/members/7', { ...member, name: 'New Co 2' });
    api.delete('/members/7');
    expect(await customersApi.get(7)).toEqual(member);
    expect(await customersApi.create(input)).toEqual(member);
    expect(api.last('post', '/members')?.body).toEqual(input);
    expect((await customersApi.update(7, { ...input, name: 'New Co 2' })).name).toBe('New Co 2');
    expect(api.last('put', '/members/7')?.body).toEqual({ ...input, name: 'New Co 2' });
    await customersApi.remove(7);
    expect(api.calls('delete', '/members/7')).toHaveLength(1);
  });
  it('rejects with the backend message', async () => {
    api.fail('get', '/members/99', 404, 'Member not found');
    await expect(customersApi.get(99)).rejects.toThrow('Member not found');
    api.fail('post', '/members', 422, 'Validation failed', [{ path: 'body.phone', message: 'Must be 10 digits' }]);
    await expect(customersApi.create(input)).rejects.toMatchObject({ status: 422, fieldErrors: { phone: 'Must be 10 digits' } });
  });
  it('toCustomer is total', () => {
    expect(toCustomer({})).toEqual({ id: 0, name: '', phone: '', phone1: '', email: '', landmark: '', city: '', state: '', pincode: '' });
  });
});

describe('materialsApi (/materials)', () => {
  it('lists, creates and deletes', async () => {
    api.get('/materials', [{ id: 1, name: 'Box' }]);
    api.post('/materials', { id: 2, name: 'Bag' }, 201);
    api.delete('/materials/2');
    expect(await materialsApi.list()).toEqual([{ id: 1, name: 'Box' }]);
    expect(await materialsApi.create({ name: 'Bag' })).toEqual({ id: 2, name: 'Bag' });
    expect(api.last('post', '/materials')?.body).toEqual({ name: 'Bag' });
    await materialsApi.remove(2);
    expect(api.calls('delete', '/materials/2')).toHaveLength(1);
  });
});

describe('departmentsApi / positionsApi', () => {
  it('department CRUD; get() reads the list (no GET /:id route) and 404s when missing', async () => {
    api.get('/departments', [{ id: 1, name: 'Ops' }, { id: 2, name: 'Accounts' }]);
    api.post('/departments', { id: 3, name: 'Security' }, 201);
    api.put('/departments/3', { id: 3, name: 'Guards' });
    expect(await departmentsApi.get(2)).toEqual({ id: 2, name: 'Accounts' });
    await expect(departmentsApi.get(9)).rejects.toBeInstanceOf(ApiError);
    await expect(departmentsApi.get(9)).rejects.toThrow('Department not found');
    expect((await departmentsApi.create({ name: 'Security' })).id).toBe(3);
    expect((await departmentsApi.update(3, { name: 'Guards' })).name).toBe('Guards');
    expect(api.last('put')?.body).toEqual({ name: 'Guards' });
  });
  it('department delete in use rejects with the 409 message', async () => {
    api.fail('delete', '/departments/1', 409, 'Department is in use by employees');
    await expect(departmentsApi.remove(1)).rejects.toMatchObject({ status: 409, message: 'Department is in use by employees' });
  });
  it('positions carry a numeric per day salary (string values are converted)', async () => {
    api.get('/positions', [{ id: 1, name: 'Driver', perDaySalary: 700 }, { id: 2, name: 'Cleaner', perDaySalary: '450' }]);
    api.put('/positions/1', { id: 1, name: 'Driver', perDaySalary: 750 });
    const rows = await positionsApi.list();
    expect(rows.map((p) => p.perDaySalary)).toEqual([700, 450]);
    expect(rows[0]).not.toHaveProperty('departmentId');
    expect((await positionsApi.update(1, { name: 'Driver', perDaySalary: 750 })).perDaySalary).toBe(750);
    expect(api.last('put', '/positions/1')?.body).toEqual({ name: 'Driver', perDaySalary: 750 });
    expect(toPosition({ id: 3, name: 'x', perDaySalary: 'abc' }).perDaySalary).toBe(0);
  });
});

describe('dashboardApi', () => {
  it('GET /dashboard', async () => {
    api.get('/dashboard', { parcels: 1, staff: 2, vehicles: 3, customers: 4 });
    expect(await dashboardApi.counts()).toEqual({ parcels: 1, staff: 2, vehicles: 3, customers: 4 });
  });
});
