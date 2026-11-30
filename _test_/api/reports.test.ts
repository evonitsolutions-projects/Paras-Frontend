import { reportsApi } from '../../src/api/reports';
import { api } from '../helpers/mockApi';
import { PARCELS, trip } from '../fixtures/parcels';

const R = { from: '2026-11-20', to: '2026-11-21' };
const line = (p = PARCELS[0]!) => ({ trip: trip({ id: 9, parcelId: p.id }), parcel: p, paid: 0, toPay: p.total, status: 'To Pay' });
const qs = (params: unknown) => String(params);

describe('reportsApi', () => {
  it('dayBook and dayBookParcels send the range and map totals', async () => {
    api.get('/reports/daybook', { ...R, totalParcels: 205, totalPackages: '484', totalAmount: 34161 });
    expect(await reportsApi.dayBook(R.from, R.to)).toEqual({ ...R, totalParcels: 205, totalPackages: 484, totalAmount: 34161 });
    expect(api.last('get', '/reports/daybook')?.params).toEqual(R);
    api.get('/reports/daybook/parcels', { ...R, totals: { count: 3, packages: 21, amount: 2030 }, rows: PARCELS });
    const d = await reportsApi.dayBookParcels(R.from, R.to);
    expect(d.totals).toEqual({ count: 3, packages: 21, amount: 2030 });
    expect(d.rows.map((p) => p.id)).toEqual([103, 102, 101]);
  });

  it('tripsheets summary and trip detail (paid / to pay lines from the backend)', async () => {
    api.get('/reports/tripsheets', { ...R, rows: [{ vehicleId: 1, vehicleNo: 'MH12', totalParcels: 2, totalAmount: 1470, date: '2026-11-21' }] });
    expect(await reportsApi.tripsheets(R.from, R.to)).toEqual([{ vehicleId: 1, vehicleNo: 'MH12', totalParcels: 2, totalAmount: 1470, date: '2026-11-21' }]);
    api.get('/reports/tripsheets/1', {
      ...R, header: { vehicleNo: 'MH12', owner: 'Ravi', driver: 'Ramesh', hamali1: 'G', hamali2: '', diesel: 3000, toll: 0, hamaliCharge: 500 },
      lines: [line()], crossTotal: 30, toPayTotal: 560, paidTotal: 0, total: 560, hamaliDiesel: 3500, crossToll: 30, mainTotal: -2970,
    });
    const d = await reportsApi.tripDetail(1, R.from, R.to);
    expect(api.last('get', '/reports/tripsheets/1')?.params).toEqual(R);
    expect(d.header.owner).toBe('Ravi');
    expect(d.lines[0]).toMatchObject({ parcel: { id: 103 }, trip: { id: 9 }, paid: 0, toPay: 560, status: 'To Pay' });
    expect(d.mainTotal).toBe(-2970);
    api.fail('get', '/reports/tripsheets/99', 404, 'Vehicle not found');
    await expect(reportsApi.tripDetail(99, R.from, R.to)).rejects.toMatchObject({ status: 404 });
  });

  it('individual and cross send the trimmed name', async () => {
    api.get('/reports/individual', { name: 'Kumar', ...R, rows: [PARCELS[0]], totals: { parcels: 1, packages: 7, amount: 560, paid: 0, toPay: 560 } });
    const i = await reportsApi.individual(' Kumar ', R.from, R.to);
    expect(api.last('get', '/reports/individual')?.params).toEqual({ name: 'Kumar', ...R });
    expect(i.totals).toEqual({ parcels: 1, packages: 7, amount: 560, paid: 0, toPay: 560 });
    api.get('/reports/cross', { name: 'Kumar', ...R, rows: [PARCELS[0]], total: 30 });
    expect((await reportsApi.cross('Kumar', R.from, R.to)).total).toBe(30);
  });

  it('destination reports send repeated places in the chosen order', async () => {
    api.get('/reports/destination', { ...R, places: ['Surat', 'Pune'], lines: [line()] });
    const d = await reportsApi.destination(['Surat', 'Pune'], R.from, R.to);
    expect(qs(api.last('get', '/reports/destination')?.params)).toBe('from=2026-11-20&to=2026-11-21&places=Surat&places=Pune');
    expect(d.lines[0]!.toPay).toBe(560);
    api.get('/reports/new-destination', { ...R, places: ['Pune'], rows: [{ parcel: PARCELS[0], actAmt: 520, paid: 0, toPay: 560, status: 'To Pay' }], totals: { cross: 30, act: 520, paid: 0, toPay: 560 } });
    const n = await reportsApi.newDestination(['Pune'], R.from, R.to);
    expect(n.rows[0]).toMatchObject({ actAmt: 520, status: 'To Pay' });
    expect(n.totals).toEqual({ cross: 30, act: 520, paid: 0, toPay: 560 });
  });

  it('crossExport downloads the backend file under its attachment name', async () => {
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    const createUrl = vi.fn(() => 'blob:x');
    Object.assign(URL, { createObjectURL: createUrl, revokeObjectURL: vi.fn() });
    let download = '';
    click.mockImplementation(function (this: HTMLAnchorElement) { download = this.download; });
    api.mock.onGet('/reports/cross/export').reply(200, new Blob(['<table></table>']), { 'content-disposition': 'attachment; filename="cross 2.xls"' });
    await reportsApi.crossExport('Kumar', R.from, R.to);
    const req = api.last('get', '/reports/cross/export')!;
    expect(req.params).toEqual({ name: 'Kumar', ...R });
    expect(req.config.responseType).toBe('blob');
    expect(createUrl).toHaveBeenCalled();
    expect(download).toBe('cross 2.xls');
    click.mockRestore();
  });
});
