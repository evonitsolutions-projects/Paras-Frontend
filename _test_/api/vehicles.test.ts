import { vehiclesApi, toVehicle } from '../../src/api/vehicles';
import { vehicleTypesApi } from '../../src/api/vehicleTypes';
import type { VehicleInput } from '../../src/types/vehicle';
import { api } from '../helpers/mockApi';
import { VEHICLES, VEHICLE_TYPES, formFields } from '../fixtures/hr';

const input: VehicleInput = {
  vehicleNo: 'MH12ZZ0001', chesisNo: 'CH1', ownerName: 'Owner', type: 'Tempo', brand: 'Tata', mobile: '9000000001', capacity: '1 Ton',
  registerDate: '2024-01-01', availableStatus: 1, rcEx: '2027-01-01', licenseEx: '2027-01-02', insuranceEx: '2027-01-03', pucEx: '2027-01-04',
};
const pdf = (name: string) => new File(['x'], name, { type: 'application/pdf' });

describe('toVehicle', () => {
  it('maps the backend row, turning numeric strings into numbers and nulls into empty strings', () => {
    expect(toVehicle({ ...VEHICLES[0], id: '1', availableStatus: '2', insurance: null })).toEqual({ ...VEHICLES[0], id: 1, availableStatus: 2, insurance: '' });
  });
});

describe('vehiclesApi (/vehicles)', () => {
  it('list -> GET /vehicles, sending only the given register-date bounds', async () => {
    api.get('/vehicles', VEHICLES);
    expect(await vehiclesApi.list()).toEqual(VEHICLES);
    expect(api.last('get', '/vehicles')?.params).toEqual({});
    await vehiclesApi.list({ from: '2023-01-01', to: '' });
    expect(api.last('get', '/vehicles')?.params).toEqual({ from: '2023-01-01' });
  });

  it('get, available, expiry and remove hit their routes', async () => {
    api.get('/vehicles/1', VEHICLES[0]);
    api.get('/vehicles/available', VEHICLES.filter((v) => v.availableStatus === 1));
    api.get('/vehicles/expiry', [{ id: 4, vehicleNo: 'KA22KL1122', ownerName: 'Bhanwar Lal', rcEx: '2027-06-30', insuranceEx: '2027-02-10', licenseEx: '2027-03-15', pucEx: '2027-01-20', rcBook: 'a.pdf', insurance: null, license: 'b.pdf', puc: 'c.pdf' }]);
    api.delete('/vehicles/1');
    expect((await vehiclesApi.get(1)).vehicleNo).toBe('MH12AB1234');
    expect((await vehiclesApi.available()).every((v) => v.availableStatus === 1)).toBe(true);
    expect(await vehiclesApi.expiry()).toEqual([expect.objectContaining({ id: 4, insurance: '', rcBook: 'a.pdf', pucEx: '2027-01-20' })]);
    await vehiclesApi.remove(1);
    expect(api.calls('delete', '/vehicles/1')).toHaveLength(1);
  });

  it('create -> multipart POST with the text fields and the four files', async () => {
    api.post('/vehicles', { ...input, id: 9, rcBook: 'u1.pdf', license: 'u2.pdf', insurance: 'u3.pdf', puc: 'u4.pdf' }, 201);
    const v = await vehiclesApi.create(input, { rcBook: pdf('rc.pdf'), license: pdf('lic.pdf'), insurance: pdf('ins.pdf'), puc: pdf('puc.pdf') });
    expect(v).toMatchObject({ id: 9, rcBook: 'u1.pdf' });
    const body = api.last('post', '/vehicles')!.body;
    expect(body).toBeInstanceOf(FormData);
    expect(formFields(body)).toEqual({
      vehicleNo: 'MH12ZZ0001', chesisNo: 'CH1', ownerName: 'Owner', type: 'Tempo', brand: 'Tata', mobile: '9000000001', capacity: '1 Ton',
      registerDate: '2024-01-01', availableStatus: '1', rcEx: '2027-01-01', licenseEx: '2027-01-02', insuranceEx: '2027-01-03', pucEx: '2027-01-04',
      rcBook: 'file:rc.pdf', license: 'file:lic.pdf', insurance: 'file:ins.pdf', puc: 'file:puc.pdf',
    });
  });

  it('update -> multipart PUT with only the chosen files (the others are kept by the server)', async () => {
    api.put('/vehicles/1', VEHICLES[0]);
    await vehiclesApi.update(1, input, { license: pdf('new-lic.pdf') });
    const f = formFields(api.last('put', '/vehicles/1')!.body);
    expect(f.license).toBe('file:new-lic.pdf');
    expect(f).not.toHaveProperty('rcBook');
    expect(f).not.toHaveProperty('insurance');
    expect(f).not.toHaveProperty('puc');
    expect(f.vehicleNo).toBe('MH12ZZ0001');
  });

  it('surfaces backend errors (422 field list, 409 in use)', async () => {
    api.fail('post', '/vehicles', 422, 'Validation failed', [{ path: 'body.mobile', message: 'Must be 10 digits' }]);
    await expect(vehiclesApi.create(input, {})).rejects.toThrow('mobile: Must be 10 digits');
    api.fail('delete', '/vehicles/2', 409, 'Vehicle has tripsheet entries and cannot be deleted');
    await expect(vehiclesApi.remove(2)).rejects.toThrow('Vehicle has tripsheet entries and cannot be deleted');
  });

  it('documentUrl points at the authed document route', () => {
    expect(vehiclesApi.documentUrl(4, 'puc')).toMatch(/\/vehicles\/4\/documents\/puc$/);
  });

  it('download fetches the document as a blob and saves it under the server file name', async () => {
    api.get('/vehicles/4/documents/insurance', (req) => {
      expect(req.config.responseType).toBe('blob');
      return [200, new Blob(['%PDF']), { 'content-disposition': 'attachment; filename="insurance.pdf"' }] as never;
    });
    const create = vi.fn(() => 'blob:x');
    const revoke = vi.fn();
    Object.assign(URL, { createObjectURL: create, revokeObjectURL: revoke });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      expect(this.download).toBe('insurance.pdf');
      expect(this.href).toBe('blob:x');
    });
    await vehiclesApi.download(4, 'insurance');
    expect(click).toHaveBeenCalledTimes(1);
    expect(create).toHaveBeenCalledTimes(1);
    click.mockRestore();
  });

  it('download of a missing document rejects with "Document not found"', async () => {
    api.get('/vehicles/4/documents/insurance', new Blob(['{}']), 404);
    await expect(vehiclesApi.download(4, 'insurance')).rejects.toThrow('Document not found');
  });
});

describe('vehicleTypesApi (/vehicles/types)', () => {
  it('lists the types in server order', async () => {
    api.get('/vehicles/types', VEHICLE_TYPES);
    expect((await vehicleTypesApi.list()).map((t) => t.name)).toEqual(['Tempo', '407', 'DOST', 'BADA DOST', 'TATA ULTRA', '408', 'bike']);
  });
  it('adds a type (trimmed) and rejects a repeat with the 409', async () => {
    api.post('/vehicles/types', { id: 9, name: 'Eicher' }, 201);
    expect(await vehicleTypesApi.create({ name: ' Eicher ' })).toEqual({ id: 9, name: 'Eicher' });
    expect(api.last('post', '/vehicles/types')?.body).toEqual({ name: 'Eicher' });
    api.fail('post', '/vehicles/types', 409, 'Vehicle type already exists');
    await expect(vehicleTypesApi.create({ name: 'Tempo' })).rejects.toMatchObject({ status: 409 });
  });
});
