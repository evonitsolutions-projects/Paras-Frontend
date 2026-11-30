import { salaryApi } from '../../src/api/salary';
import { api } from '../helpers/mockApi';
import { SALARIES } from '../fixtures/hr';

const preview = {
  employeeId: 4, name: 'Raju Thakor', department: 'Operations', position: 'Cleaner', from: '2026-12-01', to: '2026-12-31', status: 'Not Paid',
  perDay: 450, present: 2, absent: 1, presentAmount: 900, absentAmount: 450, advance: 300, total: 150,
};

describe('salaryApi (/salary)', () => {
  it('calculate -> GET /salary/calculate?employeeId&from&to and maps the server preview', async () => {
    api.get('/salary/calculate', { ...preview, total: '150', perDay: '450' });
    expect(await salaryApi.calculate(4, '2026-12-01', '2026-12-31')).toEqual(preview);
    expect(api.last('get', '/salary/calculate')?.params).toEqual({ employeeId: 4, from: '2026-12-01', to: '2026-12-31' });
  });
  it('calculate resolves null when the employee has no attendance in the range, and rejects other errors', async () => {
    api.fail('get', '/salary/calculate', 404, 'No attendance found for this employee in the selected range');
    expect(await salaryApi.calculate(4, '2030-01-01', '2030-01-31')).toBeNull();
    api.fail('get', '/salary/calculate', 404, 'Employee not found');
    await expect(salaryApi.calculate(99, '2030-01-01', '2030-01-31')).rejects.toThrow('Employee not found');
  });
  it('give -> POST { employeeId, from, to } (no client total: the server recomputes); 409 when already paid', async () => {
    api.post('/salary', { id: 3, employeeId: 4, employeeName: 'Raju Thakor', from: '2026-12-01', to: '2026-12-31', total: 150, givenDate: '2026-11-21', status: 'Paid' }, 201);
    expect(await salaryApi.give({ employeeId: 4, from: '2026-12-01', to: '2026-12-31' })).toMatchObject({ id: 3, total: 150, status: 'Paid' });
    expect(api.last('post', '/salary')?.body).toEqual({ employeeId: 4, from: '2026-12-01', to: '2026-12-31' });
    api.fail('post', '/salary', 409, 'Salary is already paid for this period');
    await expect(salaryApi.give({ employeeId: 4, from: '2026-12-01', to: '2026-12-31' })).rejects.toThrow('Salary is already paid for this period');
  });
  it('list -> GET /salary?from&to (given date)', async () => {
    api.get('/salary', SALARIES.map((s) => ({ ...s, total: String(s.total) })));
    expect(await salaryApi.list('2026-11-01', '2026-11-30')).toEqual(SALARIES);
    expect(api.last('get', '/salary')?.params).toEqual({ from: '2026-11-01', to: '2026-11-30' });
  });
});
