import { smsApi, toSmsLog } from '../../src/api/sms';
import { api } from '../helpers/mockApi';
import { SENT_SMS } from '../fixtures/hr';

describe('smsApi (/sms)', () => {
  it('send to a group / all -> POST /sms/send { target, message } and resolves the counts', async () => {
    api.post('/sms/send', { sent: 2, delivered: 0, failed: 0, gatewayEnabled: false }, 201);
    expect(await smsApi.send({ target: 1, message: 'Hello group' })).toEqual({ sent: 2, delivered: 0, failed: 0, gatewayEnabled: false });
    expect(api.last('post', '/sms/send')?.body).toEqual({ target: 1, message: 'Hello group' });
    await smsApi.send({ target: 'all', message: 'To everyone', parcelIds: [3] });
    expect(api.last('post', '/sms/send')?.body).toEqual({ target: 'all', message: 'To everyone' });
  });
  it('send to specific parcels carries the ticked parcel ids', async () => {
    api.post('/sms/send', { sent: 1, delivered: 0, failed: 0, gatewayEnabled: false }, 201);
    await smsApi.send({ target: 'specific', message: 'Parcel note', parcelIds: [5, 7] });
    expect(api.last('post', '/sms/send')?.body).toEqual({ target: 'specific', message: 'Parcel note', parcelIds: [5, 7] });
  });
  it('rejects with the backend message when there is nobody to send to', async () => {
    api.fail('post', '/sms/send', 422, 'No customers found to send to', [{ path: 'target', message: 'No customers found' }]);
    await expect(smsApi.send({ target: 4, message: 'x' })).rejects.toThrow('target: No customers found');
  });
  it('list -> GET /sms (optionally ?type) with group names', async () => {
    api.get('/sms', SENT_SMS);
    expect(await smsApi.list()).toEqual(SENT_SMS);
    await smsApi.list('group');
    expect(api.last('get', '/sms')?.params).toEqual({ type: 'group' });
    expect(toSmsLog({ id: '3', groupId: '1', parcelId: null, type: 'group' })).toMatchObject({ id: 3, groupId: 1, parcelId: null, groupName: '', type: 'group' });
  });
  it('numbers -> GET /sms/numbers?type&date', async () => {
    api.get('/sms/numbers', [{ fromPhone: '', toPhone: '9825012345' }]);
    expect(await smsApi.numbers('all', '2026-11-12 16:05:00')).toEqual([{ fromPhone: '', toPhone: '9825012345' }]);
    expect(api.last('get', '/sms/numbers')?.params).toEqual({ type: 'all', date: '2026-11-12 16:05:00' });
  });
  it('parcelContacts -> GET /parcels paged, newest first, with search; maps the phones', async () => {
    api.get('/parcels', { rows: [{ id: 9, consignorName: 'A', consignorPhone: '9825012345', consigneeName: 'B', consigneePhone: '9898123456', total: 10 }], total: 89000, page: 2, limit: 25 });
    expect(await smsApi.parcelContacts({ page: 2, limit: 25, search: ' surat ' })).toEqual({
      rows: [{ id: 9, consignorName: 'A', consignorPhone: '9825012345', consigneeName: 'B', consigneePhone: '9898123456' }], total: 89000,
    });
    expect(api.last('get', '/parcels')?.params).toEqual({ page: 2, limit: 25, sort: 'id', dir: 'desc', search: 'surat' });
    await smsApi.parcelContacts({ page: 1, limit: 25, search: '' });
    expect(api.last('get', '/parcels')?.params).toEqual({ page: 1, limit: 25, sort: 'id', dir: 'desc' });
  });
});
