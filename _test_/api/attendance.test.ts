import { attendanceApi } from '../../src/api/attendance';
import { api } from '../helpers/mockApi';

describe('attendanceApi (/attendance)', () => {
  it('addToday -> POST { entries } (no date: the server marks its own today) and resolves "added"', async () => {
    api.post('/attendance', { date: '2026-11-21', added: 2 }, 201);
    expect(await attendanceApi.addToday([{ employeeId: 1, status: 1 }, { employeeId: 2, status: 0 }])).toBe('added');
    expect(api.last('post', '/attendance')?.body).toEqual({ entries: [{ employeeId: 1, status: 1 }, { employeeId: 2, status: 0 }] });
  });
  it('addToday resolves "exists" on the 409 (today already added) and rejects other errors', async () => {
    api.fail('post', '/attendance', 409, 'Todays Attendence is already Addedd..');
    expect(await attendanceApi.addToday([{ employeeId: 1, status: 1 }])).toBe('exists');
    api.fail('post', '/attendance', 422, 'Unknown employee', [{ path: 'entries.employeeId', message: 'Employee 9 not found' }]);
    await expect(attendanceApi.addToday([{ employeeId: 9, status: 1 }])).rejects.toThrow('entries.employeeId: Employee 9 not found');
  });
  it('summary -> GET /attendance/summary?from&to, counts as numbers', async () => {
    api.get('/attendance/summary', { from: '2026-10-01', to: '2026-10-31', rows: [{ employeeId: 1, name: 'Ramesh Patel', present: '20', absent: 2 }] });
    expect(await attendanceApi.summary('2026-10-01', '2026-10-31')).toEqual({
      from: '2026-10-01', to: '2026-10-31', rows: [{ employeeId: 1, name: 'Ramesh Patel', present: 20, absent: 2 }],
    });
    expect(api.last('get', '/attendance/summary')?.params).toEqual({ from: '2026-10-01', to: '2026-10-31' });
  });
  it('forEmployee -> GET /attendance/employee/:id?from&to', async () => {
    api.get('/attendance/employee/1', {
      employee: { id: 1, name: 'Ramesh Patel' }, from: '2026-10-01', to: '2026-10-31',
      records: [{ id: 5, employeeId: 1, date: '2026-10-01', status: 1 }, { id: 6, employeeId: 1, date: '2026-10-02', status: '0' }], present: 1, absent: 1,
    });
    const r = await attendanceApi.forEmployee(1, '2026-10-01', '2026-10-31');
    expect(r.employee).toEqual({ id: 1, name: 'Ramesh Patel' });
    expect(r.records.map((x) => x.status)).toEqual([1, 0]);
    expect(r).toMatchObject({ present: 1, absent: 1 });
    expect(api.last('get', '/attendance/employee/1')?.params).toEqual({ from: '2026-10-01', to: '2026-10-31' });
  });
});
