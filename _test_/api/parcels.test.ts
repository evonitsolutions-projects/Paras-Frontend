import { parcelsApi, toParcel } from '../../src/api/parcels';
import { ApiError } from '../../src/api/http';
import type { ParcelInput } from '../../src/types/parcel';
import { api } from '../helpers/mockApi';
import { PARCELS, paged, parcel } from '../fixtures/parcels';

const input: ParcelInput = {
  date: '2026-11-20',
  consignorName: 'A', consignorPhone: '9000000001', consignorPhone1: '', consignorAddress: 'addr a', fromCity: 'Belgaum',
  consigneeName: 'B', consigneePhone: '9000000002', consigneePhone1: '', toCity: 'Pune',
  invoice: 'INV-1', material: 'Steel Pipes,Rice Bags,', noOfPackage: '4,2,', description: 'd', weight: '10',
  freight: 500, hamali: 50, crossAmount: 30, otherCharges: 20, amtPaid: 100, statusOfAmount: 1,
};

describe('toParcel', () => {
  it('keeps numbers, converts numeric strings, fills missing strings and normalises the statuses', () => {
    const p = toParcel({ id: '7', date: '2026-11-20T00:00:00.000Z', freight: '500', total: 610, consignorName: null, statusOfAmount: 0, parcelStatus: '2' });
    expect(p).toMatchObject({ id: 7, date: '2026-11-20', freight: 500, total: 610, consignorName: '', hamali: 0, statusOfAmount: 2, parcelStatus: 2 });
    expect(toParcel({ id: 1, statusOfAmount: 1 }).statusOfAmount).toBe(1);
    expect(toParcel({ id: 1 }).parcelStatus).toBe(1);
  });
});

describe('parcelsApi', () => {
  it('query: GET /parcels with paging, sort, the date range and search; maps rows and total', async () => {
    api.get('/parcels', paged(PARCELS, 89608));
    const r = await parcelsApi.query({ page: 2, limit: 25, sort: 'id', dir: 'desc', from: '2026-11-01', to: '2026-11-21', search: ' ganesh ' });
    expect(api.last('get', '/parcels')?.params).toEqual({ page: 2, limit: 25, sort: 'id', dir: 'desc', from: '2026-11-01', to: '2026-11-21', search: 'ganesh' });
    expect(r.total).toBe(89608);
    expect(r.rows.map((p) => p.id)).toEqual([103, 102, 101]);
  });

  it('query leaves out empty filters', async () => {
    api.get('/parcels', paged([]));
    await parcelsApi.query({ page: 1, limit: 25, search: '   ', from: '', to: undefined });
    expect(api.last('get', '/parcels')?.params).toEqual({ page: 1, limit: 25 });
  });

  it('get / create / update / remove hit the REST routes and send the form input as is', async () => {
    api.get('/parcels/7', parcel({ id: 7 }));
    api.post('/parcels', { ...input, id: 90600, total: 610, amtPending: 510, parcelStatus: 1 }, 201);
    api.put('/parcels/7', { ...input, id: 7, total: 610, amtPending: 510, parcelStatus: 2 });
    api.delete('/parcels/7');
    expect((await parcelsApi.get(7)).id).toBe(7);
    const created = await parcelsApi.create(input);
    expect(api.last('post', '/parcels')?.body).toEqual(input);
    expect(created).toMatchObject({ id: 90600, total: 610, amtPending: 510, parcelStatus: 1 });
    const updated = await parcelsApi.update(7, input);
    expect(api.last('put', '/parcels/7')?.body).toEqual(input);
    expect(updated.parcelStatus).toBe(2);
    await parcelsApi.remove(7);
    expect(api.calls('delete', '/parcels/7')).toHaveLength(1);
  });

  it('rejects with the backend message (404, 422 field errors)', async () => {
    api.fail('get', '/parcels/9', 404, 'Parcel not found');
    await expect(parcelsApi.get(9)).rejects.toMatchObject({ status: 404, message: 'Parcel not found' });
    api.fail('post', '/parcels', 422, 'Validation failed', [{ path: 'body.consignorPhone', message: 'Must be 10 digits' }]);
    const e = await parcelsApi.create(input).catch((x: unknown) => x);
    expect(e).toBeInstanceOf(ApiError);
    expect((e as ApiError).message).toBe('consignorPhone: Must be 10 digits');
  });

  it('unassigned: GET /tripsheets/unassigned', async () => {
    api.get('/tripsheets/unassigned', [PARCELS[0], PARCELS[1]]);
    expect((await parcelsApi.unassigned()).map((p) => p.id)).toEqual([103, 102]);
  });
});
