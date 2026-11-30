import { tripsheetsApi, toTripsheet } from '../../src/api/tripsheets';
import { api } from '../helpers/mockApi';
import { PARCELS, trip } from '../fixtures/parcels';

const input = { vehicleId: 1, parcelIds: [103, 102], assignedDate: '2026-11-21', driverName: 'Ramesh', hamali1: 'Ganesh', hamali2: '', diesel: 3000, toll: 0, hamaliCharge: 500 };

describe('tripsheetsApi', () => {
  it('toTripsheet maps numbers and dates', () => {
    expect(toTripsheet({ id: '5', vehicleId: 2, parcelId: '9', assignedDate: '2026-11-21', diesel: '3000', driverName: null }))
      .toEqual({ id: 5, vehicleId: 2, parcelId: 9, assignedDate: '2026-11-21', driverName: '', hamali1: '', hamali2: '', diesel: 3000, toll: 0, hamaliCharge: 0 });
  });

  it('assign posts the form and returns the assigned / skipped ids', async () => {
    api.post('/tripsheets', { assigned: [103], skipped: [102] }, 201);
    expect(await tripsheetsApi.assign(input)).toEqual({ assigned: [103], skipped: [102] });
    expect(api.last('post', '/tripsheets')?.body).toEqual(input);
  });

  it('byVehicle: GET /tripsheets/vehicle/:id?from&to -> rows with their parcels', async () => {
    api.get('/tripsheets/vehicle/1', { vehicleId: 1, from: '2026-11-20', to: '2026-11-21', rows: [{ ...trip({ id: 9, parcelId: 103 }), parcel: PARCELS[0] }] });
    const r = await tripsheetsApi.byVehicle(1, '2026-11-20', '2026-11-21');
    expect(api.last('get', '/tripsheets/vehicle/1')?.params).toEqual({ from: '2026-11-20', to: '2026-11-21' });
    expect(r.vehicleId).toBe(1);
    expect(r.rows[0]).toMatchObject({ id: 9, parcelId: 103, driverName: 'Ramesh', parcel: { id: 103, total: 560 } });
  });

  it('vehicleTotals: GET /tripsheets/vehicles', async () => {
    api.get('/tripsheets/vehicles', [{ vehicleId: 2, vehicleNo: 'MH04', type: '407', ownerMobile: '94', totalPackages: '41', totalAmount: 1970 }]);
    expect(await tripsheetsApi.vehicleTotals()).toEqual([{ vehicleId: 2, vehicleNo: 'MH04', type: '407', ownerMobile: '94', totalPackages: 41, totalAmount: 1970 }]);
  });

  it('cancel: DELETE /tripsheets/:id returns the parcel id; errors carry the backend message', async () => {
    api.delete('/tripsheets/9', { parcelId: 103 }, 200);
    expect(await tripsheetsApi.cancel(9)).toEqual({ parcelId: 103 });
    api.fail('delete', '/tripsheets/10', 404, 'Tripsheet not found');
    await expect(tripsheetsApi.cancel(10)).rejects.toMatchObject({ status: 404, message: 'Tripsheet not found' });
  });
});
