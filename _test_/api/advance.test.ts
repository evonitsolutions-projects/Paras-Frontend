import { advanceApi, toAdvance } from '../../src/api/advance';
import { api } from '../helpers/mockApi';
import { ADVANCES } from '../fixtures/hr';

describe('advanceApi (/advances)', () => {
  it('list -> GET /advances (optionally ?status), amounts as numbers', async () => {
    api.get('/advances', ADVANCES.map((a) => ({ ...a, amount: String(a.amount) })));
    expect(await advanceApi.list()).toEqual(ADVANCES);
    expect(api.last('get', '/advances')?.params).toEqual({});
    await advanceApi.list(0);
    expect(api.last('get', '/advances')?.params).toEqual({ status: 0 });
  });
  it('give -> POST { employeeId, amount, purpose } (the server dates it today, not returned)', async () => {
    api.post('/advances', { id: 7, employeeId: 3, employeeName: 'Imran Shaikh', amount: 750, purpose: 'Rent', date: '2026-11-21', status: 0 }, 201);
    expect(await advanceApi.give({ employeeId: 3, amount: 750, purpose: 'Rent' })).toMatchObject({ id: 7, date: '2026-11-21', status: 0 });
    expect(api.last('post', '/advances')?.body).toEqual({ employeeId: 3, amount: 750, purpose: 'Rent' });
  });
  it('markReturned -> POST /advances/employees/:id/accept (all of the employee advances, as PHP)', async () => {
    api.post('/advances/employees/4/accept', { updated: 1 });
    await advanceApi.markReturned(4);
    expect(api.calls('post', '/advances/employees/4/accept')).toHaveLength(1);
    api.fail('post', '/advances/employees/9/accept', 404, 'No pending advances for this employee');
    await expect(advanceApi.markReturned(9)).rejects.toThrow('No pending advances for this employee');
  });
  it('toAdvance keeps only status 0 / 1', () => {
    expect(toAdvance({ ...ADVANCES[0], status: '1' }).status).toBe(1);
    expect(toAdvance({ ...ADVANCES[0], status: null }).status).toBe(0);
  });
});
