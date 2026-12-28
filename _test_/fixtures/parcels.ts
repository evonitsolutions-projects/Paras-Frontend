/** Test-owned parcel / tripsheet / vehicle fixtures (shapes = backend JSON). Never import src/data. */
import type { Parcel } from '../../src/types/parcel';
import type { Tripsheet } from '../../src/types/tripsheet';
import type { Vehicle } from '../../src/types/vehicle';

export const TODAY = '2026-11-21';

export const parcel = (o: Partial<Parcel> & { id: number }): Parcel => ({
  date: TODAY, consignorName: 'Shree Ganesh Textiles', consignorPhone: '9825012345', consignorPhone1: '', consignorAddress: 'Ring Road Surat',
  fromCity: 'Belgaum', consigneeName: 'Patel Brothers Traders', consigneePhone: '9898123456', consigneePhone1: '', toCity: 'Pune', invoice: '',
  material: 'Steel Pipes,Rice Bags,', noOfPackage: '3,4,', description: '', weight: '12', freight: 500, hamali: 20, crossAmount: 30, otherCharges: 0,
  total: 560, amtPaid: 0, amtPending: 560, statusOfAmount: 1, parcelStatus: 1, ...o,
});

/** Three parcels: one To Pay, one Paid, one older and on a trip. */
export const PARCELS: Parcel[] = [
  parcel({ id: 103, consignorName: 'Kumar Electricals', consigneeName: 'Gupta Medical Agencies', toCity: 'Pune', invoice: 'INV-7' }),
  parcel({ id: 102, consignorName: 'Patel Brothers Traders', consigneeName: 'Reddy Pharma Distributors', toCity: 'Surat', freight: 900, hamali: 0, crossAmount: 0, total: 910, amtPaid: 910, amtPending: 0, statusOfAmount: 2 }),
  parcel({ id: 101, date: '2026-11-20', consignorName: 'Iyer Coir Exports', consigneeName: 'Singh Cold Storage', toCity: 'Surat', parcelStatus: 2 }),
];

export const trip = (o: Partial<Tripsheet> & { id: number; parcelId: number }): Tripsheet => ({
  vehicleId: 1, assignedDate: TODAY, driverName: 'Ramesh', hamali1: 'Ganesh', hamali2: '', diesel: 3000, toll: 0, hamaliCharge: 500, ...o,
});

export const vehicle = (o: Partial<Vehicle> & { id: number }): Vehicle => ({
  vehicleNo: `MH-${o.id}`, chesisNo: '', ownerName: 'Owner', type: 'Truck', brand: '', mobile: '9000000000', capacity: '',
  rcBook: '', license: '', insurance: '', puc: '', registerDate: '2020-01-01', availableStatus: 1,
  rcEx: '', licenseEx: '', insuranceEx: '', pucEx: '', ...o,
});

export const VEHICLES: Vehicle[] = [
  vehicle({ id: 1, vehicleNo: 'MH12AB1234', type: 'Tempo', ownerName: 'Ravi Patil' }),
  vehicle({ id: 2, vehicleNo: 'KA22D4953', type: 'BADA DOST' }),
];

/** Paged list reply of GET /parcels. */
export const paged = <T,>(rows: T[], total = rows.length, page = 1, limit = 25) => ({ rows, total, page, limit });

/**
 * Test fake of GET /parcels (what the backend does, in small): search over id/material/parties/addresses overrides
 * the date range; sort by an allowed key; 1-based page + limit. Plus GET/DELETE /parcels/:id. Returns the live rows.
 */
export function mockParcelList(seed: Parcel[], api: typeof import('../helpers/mockApi').api) {
  const state = { rows: structuredClone(seed) };
  api.get('/parcels', (req) => {
    const q = req.params as { from?: string; to?: string; search?: string; page?: number; limit?: number; sort?: keyof Parcel; dir?: string };
    const needle = q.search?.toLowerCase();
    let rows = state.rows.filter((p) => (needle
      ? [String(p.id), p.material, p.consignorName, p.consigneeName, p.consignorAddress, p.toCity].some((s) => s.toLowerCase().includes(needle))
      : (!q.from || p.date >= q.from) && (!q.to || p.date <= q.to)));
    const key = q.sort ?? 'id';
    const sign = q.dir === 'asc' ? 1 : -1;
    rows = [...rows].sort((a, b) => {
      const x = a[key] as string | number;
      const y = b[key] as string | number;
      return x > y ? sign : x < y ? -sign : 0;
    });
    const page = Number(q.page ?? 1);
    const limit = Number(q.limit ?? 25);
    return [200, paged(rows.slice((page - 1) * limit, page * limit), rows.length, page, limit)];
  });
  api.get(/^\/parcels\/\d+$/, (req) => {
    const row = state.rows.find((p) => p.id === Number(req.url.split('/').pop()));
    return row ? [200, row] : [404, { error: { code: 'NOT_FOUND', message: 'Parcel not found' } }];
  });
  api.delete(/^\/parcels\/\d+$/, (req) => {
    const id = Number(req.url.split('/').pop());
    if (!state.rows.some((p) => p.id === id)) return [404, { error: { code: 'NOT_FOUND', message: 'Parcel not found' } }];
    state.rows = state.rows.filter((p) => p.id !== id);
    return [204];
  });
  return state;
}

/** 40 parcels: ids 1..40, 30 of them dated TODAY (so the default range needs two pages of 25), alternating To Pay / Paid. */
export const MANY_PARCELS: Parcel[] = Array.from({ length: 40 }, (_, i) => {
  const id = i + 1;
  const paid = id % 2 === 0;
  const total = 100 + id * 10;
  return parcel({
    id, date: id > 10 ? TODAY : '2026-05-0' + String((id % 9) + 1),
    consignorName: `Consignor ${id}`, consigneeName: id === 3 ? 'Old Consignee Zed' : `Consignee ${id}`, consignorAddress: `Addr ${id}`, toCity: id % 3 ? 'Pune' : 'Surat',
    material: 'Steel Pipes,Rice Bags,', noOfPackage: `${id},1,`, weight: String(id),
    freight: total - 10, hamali: 0, crossAmount: 0, total, amtPaid: paid ? total : 0, amtPending: paid ? 0 : total, statusOfAmount: paid ? 2 : 1,
  });
});
