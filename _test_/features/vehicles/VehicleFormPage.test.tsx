import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { VehicleFormPage } from '../../../src/features/vehicles/pages/VehicleFormPage';
import { notify } from '../../../src/utils/notify';
import { renderRoutes } from '../renderPage';
import { api } from '../../helpers/mockApi';
import { VEHICLES, VEHICLE_TYPES, formFields } from '../../fixtures/hr';
import { MB, sizedFile } from '../../fixtures/files';

vi.mock('../../../src/utils/notify', () => ({ notify: { success: vi.fn(), error: vi.fn() } }));

/** GET/POST /vehicles/types (409 on a repeat), GET /vehicles/1, POST /vehicles, PUT /vehicles/1. */
function mockBackend() {
  const types = structuredClone(VEHICLE_TYPES);
  api.get('/vehicles/types', () => [200, structuredClone(types)]);
  api.post('/vehicles/types', (req) => {
    const name = (req.body as { name: string }).name;
    if (types.some((t) => t.name.toLowerCase() === name.toLowerCase())) return [409, { error: { code: 'CONFLICT', message: 'Vehicle type already exists' } }];
    const row = { id: types.length + 1, name };
    types.push(row);
    return [201, row];
  });
  api.get('/vehicles/1', VEHICLES[0]);
  api.post('/vehicles', (req) => [201, { ...VEHICLES[0], ...formFields(req.body), id: 99 }]);
  api.put('/vehicles/1', (req) => [200, { ...VEHICLES[0], ...formFields(req.body) }]);
  return { types };
}

beforeEach(() => { vi.clearAllMocks(); mockBackend(); });

const mount = (path: string) => renderRoutes([
  { path: '/vehicles/new', element: <VehicleFormPage /> },
  { path: '/vehicles/:id/edit', element: <VehicleFormPage /> },
  { path: '/vehicles', element: <div>vehicle list</div> },
], path);

const pdf = (name: string) => new File(['x'], name, { type: 'application/pdf' });

describe('VehicleFormPage - add (add_vehicle)', () => {
  it('has the legacy heading, placeholders, required fields and the 4 document blocks', async () => {
    mount('/vehicles/new');
    expect(screen.getByRole('heading', { level: 1, name: 'Add Vehicle' })).toBeInTheDocument();
    for (const ph of ['Vehicle Number', 'Chesis No', 'Vehicle Brand', 'Owners Name', 'Mobile Number', 'Capacity']) {
      expect(screen.getByPlaceholderText(ph)).toBeRequired();
    }
    expect(screen.getByPlaceholderText('Mobile Number')).toHaveAttribute('maxlength', '10');
    expect(screen.getByPlaceholderText('Mobile Number')).toHaveAttribute('pattern', '[0-9]{10}');
    expect(screen.getByLabelText('Registration date')).toHaveAttribute('type', 'date');
    for (const [file, expiry] of [['RC Book', 'RC Book Expiry'], ['License', 'License Expiry'], ['Insurance', 'Insurance Expiry'], ['Upload PUC', 'PUC Expiry']]) {
      expect(screen.getByLabelText(file!)).toHaveAttribute('type', 'file');
      expect(screen.getByLabelText(file!)).toBeRequired();
      expect(screen.getByLabelText(expiry!)).toHaveAttribute('type', 'date');
      expect(screen.getByLabelText(expiry!)).toBeRequired();
    }
    const status = screen.getByLabelText('Status Of availability');
    expect(within(status).getAllByRole('option').map((o) => o.textContent)).toEqual(['Status Of availability', 'Available', 'Not Available']);
    expect(screen.getByRole('button', { name: 'Save' })).toHaveAttribute('type', 'submit');
    expect(screen.getByRole('button', { name: 'Clear' })).toHaveAttribute('type', 'reset');
    expect(screen.queryByText(/driver|permit|fitness/i)).toBeNull();
  });

  it('fills the type dropdown from the vehicles list', async () => {
    mount('/vehicles/new');
    const select = screen.getByLabelText('Select Vehical');
    await within(select).findByRole('option', { name: 'BADA DOST' });
    expect(within(select).getAllByRole('option').map((o) => o.textContent)).toEqual(['Select Vehical', 'Tempo', '407', 'DOST', 'BADA DOST', 'TATA ULTRA', '408', 'bike']);
  });

  it('adds a new type through the "Add Vehical" modal and selects it from the list', async () => {
    mount('/vehicles/new');
    await userEvent.click(screen.getByRole('button', { name: 'Add Vehical' }));
    const dialog = screen.getByRole('dialog', { name: 'Add New Vehical' });
    await userEvent.type(within(dialog).getByRole('textbox'), 'Eicher');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add' }));
    await waitFor(() => expect(notify.success).toHaveBeenCalledWith('Vehical Added Successfully'));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(await within(screen.getByLabelText('Select Vehical')).findByRole('option', { name: 'Eicher' })).toBeInTheDocument();
  });

  it('refuses a repeated type with the legacy message', async () => {
    mount('/vehicles/new');
    await userEvent.click(screen.getByRole('button', { name: 'Add Vehical' }));
    await userEvent.type(within(screen.getByRole('dialog')).getByRole('textbox'), 'Tempo');
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Add' }));
    await waitFor(() => expect(notify.error).toHaveBeenCalledWith('Place Already Exist'));
    expect(within(screen.getByLabelText('Select Vehical')).getAllByRole('option', { name: 'Tempo' })).toHaveLength(1);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('shows the backend message for other type errors', async () => {
    api.fail('post', '/vehicles/types', 422, 'Validation failed', [{ path: 'body.name', message: 'Too long' }]);
    mount('/vehicles/new');
    await userEvent.click(screen.getByRole('button', { name: 'Add Vehical' }));
    await userEvent.type(within(screen.getByRole('dialog')).getByRole('textbox'), 'x'.repeat(25));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Add' }));
    await waitFor(() => expect(notify.error).toHaveBeenCalledWith('name: Too long'));
  });

  it('uploads the vehicle with its four documents (multipart) and goes to the list', async () => {
    mount('/vehicles/new');
    await within(screen.getByLabelText('Select Vehical')).findByRole('option', { name: 'Tempo' });
    await userEvent.type(screen.getByPlaceholderText('Vehicle Number'), 'MH12ZZ0001');
    await userEvent.selectOptions(screen.getByLabelText('Select Vehical'), 'Tempo');
    await userEvent.type(screen.getByPlaceholderText('Chesis No'), 'CH42');
    await userEvent.type(screen.getByPlaceholderText('Vehicle Brand'), 'Tata');
    await userEvent.type(screen.getByPlaceholderText('Owners Name'), 'Owner');
    await userEvent.type(screen.getByPlaceholderText('Mobile Number'), '9000000001');
    await userEvent.type(screen.getByLabelText('Registration date'), '2024-01-01');
    await userEvent.type(screen.getByPlaceholderText('Capacity'), '1 Ton');
    await userEvent.upload(screen.getByLabelText('RC Book'), pdf('rc.pdf'));
    await userEvent.upload(screen.getByLabelText('License'), pdf('lic.pdf'));
    await userEvent.upload(screen.getByLabelText('Insurance'), pdf('ins.pdf'));
    await userEvent.upload(screen.getByLabelText('Upload PUC'), pdf('puc.pdf'));
    await userEvent.type(screen.getByLabelText('RC Book Expiry'), '2027-01-01');
    await userEvent.type(screen.getByLabelText('License Expiry'), '2027-01-02');
    await userEvent.type(screen.getByLabelText('Insurance Expiry'), '2027-01-03');
    await userEvent.type(screen.getByLabelText('PUC Expiry'), '2027-01-04');
    await userEvent.selectOptions(screen.getByLabelText('Status Of availability'), 'Available');
    // jsdom cannot see files set by userEvent.upload when it checks the required file inputs, so submit directly.
    fireEvent.submit(screen.getByRole('form', { name: 'Vehicle' }));
    expect(await screen.findByText('vehicle list')).toBeInTheDocument();
    expect(notify.success).toHaveBeenCalledWith('Vehicle Added Successfully.');
    const req = api.last('post', '/vehicles')!;
    expect(req.body).toBeInstanceOf(FormData);
    expect(formFields(req.body)).toEqual({
      vehicleNo: 'MH12ZZ0001', chesisNo: 'CH42', ownerName: 'Owner', type: 'Tempo', brand: 'Tata', mobile: '9000000001', capacity: '1 Ton',
      registerDate: '2024-01-01', availableStatus: '1', rcEx: '2027-01-01', licenseEx: '2027-01-02', insuranceEx: '2027-01-03', pucEx: '2027-01-04',
      rcBook: 'file:rc.pdf', license: 'file:lic.pdf', insurance: 'file:ins.pdf', puc: 'file:puc.pdf',
    });
  });

  it('stays on the form with the backend message when the save fails, and blocks a double submit', async () => {
    let release: (v: [number, unknown]) => void = () => {};
    api.post('/vehicles', () => new Promise<[number, unknown]>((r) => { release = r; }));
    mount('/vehicles/new');
    await within(screen.getByLabelText('Select Vehical')).findByRole('option', { name: 'Tempo' });
    fireEvent.submit(screen.getByRole('form', { name: 'Vehicle' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled());
    fireEvent.submit(screen.getByRole('form', { name: 'Vehicle' }));
    release([422, { error: { code: 'VALIDATION_ERROR', message: 'All four documents are required', details: [{ path: 'rcBook', message: 'File is required' }] } }]);
    await waitFor(() => expect(notify.error).toHaveBeenCalledWith('rcBook: File is required'));
    expect(api.calls('post', '/vehicles')).toHaveLength(1);
    expect(screen.queryByText('vehicle list')).toBeNull();
    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled();
  });
});

describe('VehicleFormPage - document size (25 MB per file, as the backend MAX_UPLOAD_MB)', () => {
  const TOO_BIG = 'Insurance: "insurance-scan.pdf" is 30.0 MB, larger than the 25 MB limit per file. Please choose a smaller file.';

  async function fillAll() {
    await within(screen.getByLabelText('Select Vehical')).findByRole('option', { name: 'Tempo' });
    await userEvent.type(screen.getByPlaceholderText('Vehicle Number'), 'MH12ZZ0001');
    await userEvent.selectOptions(screen.getByLabelText('Select Vehical'), 'Tempo');
    await userEvent.type(screen.getByPlaceholderText('Owners Name'), 'Owner');
    await userEvent.upload(screen.getByLabelText('RC Book'), pdf('rc.pdf'));
    await userEvent.upload(screen.getByLabelText('License'), sizedFile('lic.pdf', 12 * MB));
    await userEvent.upload(screen.getByLabelText('Upload PUC'), pdf('puc.pdf'));
  }

  it('names the file and the limit as soon as a too-big document is chosen', async () => {
    mount('/vehicles/new');
    await userEvent.upload(screen.getByLabelText('Insurance'), sizedFile('insurance-scan.pdf', 30 * MB));
    expect(await screen.findByText(TOO_BIG)).toBeInTheDocument();
    await userEvent.upload(screen.getByLabelText('Insurance'), pdf('ins.pdf'));
    expect(screen.queryByText(TOO_BIG)).toBeNull();
  });

  it('does not send a too-big document: shows the message and keeps everything typed', async () => {
    mount('/vehicles/new');
    await fillAll();
    await userEvent.upload(screen.getByLabelText('Insurance'), sizedFile('insurance-scan.pdf', 30 * MB));
    fireEvent.submit(screen.getByRole('form', { name: 'Vehicle' }));
    await waitFor(() => expect(notify.error).toHaveBeenCalledWith(TOO_BIG));
    expect(api.calls('post', '/vehicles')).toHaveLength(0);
    expect(screen.getByPlaceholderText('Vehicle Number')).toHaveValue('MH12ZZ0001');
    expect(screen.getByPlaceholderText('Owners Name')).toHaveValue('Owner');
    expect(screen.getByLabelText('Select Vehical')).toHaveValue('Tempo');
    expect((screen.getByLabelText('RC Book') as HTMLInputElement).files?.[0]?.name).toBe('rc.pdf');
    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled();
  });

  it('sends a 12 MB document (under the limit)', async () => {
    mount('/vehicles/new');
    await fillAll();
    await userEvent.upload(screen.getByLabelText('Insurance'), pdf('ins.pdf'));
    fireEvent.submit(screen.getByRole('form', { name: 'Vehicle' }));
    expect(await screen.findByText('vehicle list')).toBeInTheDocument();
    expect(formFields(api.last('post', '/vehicles')!.body)).toMatchObject({ license: 'file:lic.pdf' });
  });

  it('shows the backend 413 message and keeps the form filled', async () => {
    api.fail('post', '/vehicles', 413, 'File is too large');
    mount('/vehicles/new');
    await fillAll();
    await userEvent.upload(screen.getByLabelText('Insurance'), pdf('ins.pdf'));
    fireEvent.submit(screen.getByRole('form', { name: 'Vehicle' }));
    await waitFor(() => expect(notify.error).toHaveBeenCalledWith('File is too large'));
    expect(screen.queryByText('vehicle list')).toBeNull();
    expect(screen.getByPlaceholderText('Vehicle Number')).toHaveValue('MH12ZZ0001');
    expect((screen.getByLabelText('License') as HTMLInputElement).files?.[0]?.name).toBe('lic.pdf');
  });

  it('checks a replacement document on update too', async () => {
    mount('/vehicles/1/edit');
    await screen.findByPlaceholderText('Vehicle Number');
    await userEvent.upload(screen.getByLabelText('Insurance'), sizedFile('insurance-scan.pdf', 30 * MB));
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(notify.error).toHaveBeenCalledWith(TOO_BIG));
    expect(api.calls('put', '/vehicles/1')).toHaveLength(0);
  });
});

describe('VehicleFormPage - update (update_vehicle)', () => {
  it('is prefilled, keeps files optional and offers Save and Back', async () => {
    mount('/vehicles/1/edit');
    expect(screen.getByRole('heading', { level: 1, name: 'Update Vehicle' })).toBeInTheDocument();
    expect(await screen.findByPlaceholderText('Vehicle Number')).toHaveValue('MH12AB1234');
    expect(screen.getByPlaceholderText('Owners Name')).toHaveValue('Ramesh Patel');
    expect(screen.getByLabelText('Registration date')).toHaveValue('2022-04-12');
    expect(screen.getByLabelText('Insurance Expiry')).toBeRequired();
    for (const l of ['RC Book', 'License', 'Insurance', 'Upload PUC']) expect(screen.getByLabelText(l)).not.toBeRequired();
    expect(within(screen.getByLabelText('Status Of availability')).getAllByRole('option').map((o) => o.textContent)).toEqual(['Available', 'Not Available']);
    expect(screen.getByRole('link', { name: 'Back' })).toHaveAttribute('href', '/vehicles');
  });

  it('sends only the newly chosen file, so the server keeps the other stored documents', async () => {
    mount('/vehicles/1/edit');
    const brand = await screen.findByPlaceholderText('Vehicle Brand');
    await userEvent.clear(brand);
    await userEvent.type(brand, 'Eicher');
    await userEvent.upload(screen.getByLabelText('License'), pdf('new-lic.pdf'));
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('vehicle list')).toBeInTheDocument();
    expect(notify.success).toHaveBeenCalledWith('Vehicle Updated Successfull..');
    const sent = formFields(api.last('put', '/vehicles/1')!.body);
    expect(sent).toMatchObject({ brand: 'Eicher', vehicleNo: 'MH12AB1234', license: 'file:new-lic.pdf', availableStatus: '1', insuranceEx: '2027-02-10' });
    expect(sent).not.toHaveProperty('rcBook');
    expect(sent).not.toHaveProperty('insurance');
    expect(sent).not.toHaveProperty('puc');
  });

  it('tells a missing vehicle apart (backend 404 message)', async () => {
    api.fail('get', '/vehicles/1', 404, 'Vehicle not found');
    mount('/vehicles/1/edit');
    expect(await screen.findByText('Vehicle not found')).toBeInTheDocument();
    expect(screen.queryByPlaceholderText('Vehicle Number')).toBeNull();
  });

  it('uses the same type list', async () => {
    mount('/vehicles/1/edit');
    await screen.findByPlaceholderText('Vehicle Number');
    const select = screen.getByLabelText('Select Vehical');
    await within(select).findByRole('option', { name: 'bike' });
    expect(within(select).getAllByRole('option').map((o) => o.textContent)).toEqual(['Tempo', '407', 'DOST', 'BADA DOST', 'TATA ULTRA', '408', 'bike']);
    expect(select).toHaveValue('Tempo');
  });
});
