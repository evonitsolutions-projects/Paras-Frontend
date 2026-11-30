import { searchCities, searchCustomers, searchMaterials, searchVehicleTypes } from '../../src/api/lookup';
import { api } from '../helpers/mockApi';

describe('lookup (/lookup/*)', () => {
  it.each([
    ['customers', searchCustomers],
    ['materials', searchMaterials],
    ['cities', searchCities],
    ['vehicle-types', searchVehicleTypes],
  ] as const)('GET /lookup/%s?q= returns Option rows', async (kind, fn) => {
    api.get(`/lookup/${kind}`, [{ value: 3, label: 'Three' }, { value: '4', label: 'Four' }]);
    expect(await fn('  thr ')).toEqual([{ value: 3, label: 'Three' }, { value: 4, label: 'Four' }]);
    expect(api.last('get', `/lookup/${kind}`)?.params).toEqual({ q: 'thr' });
  });
  it('no match returns empty', async () => {
    api.get('/lookup/materials', []);
    expect(await searchMaterials('zzzzqq')).toEqual([]);
  });
  it('caps q at 100 characters (backend limit)', async () => {
    api.get('/lookup/customers', []);
    await searchCustomers('x'.repeat(150));
    expect((api.last('get', '/lookup/customers')?.params.q as string).length).toBe(100);
  });
});
