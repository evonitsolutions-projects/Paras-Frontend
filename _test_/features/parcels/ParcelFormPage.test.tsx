import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ParcelFormPage } from '../../../src/features/parcels/pages/ParcelFormPage';
import { notify } from '../../../src/utils/notify';
import type { Parcel } from '../../../src/types/parcel';
import { renderRoutes } from '../renderPage';
import { api } from '../../helpers/mockApi';
import { CUSTOMERS, mockMasters } from '../../fixtures/masters';
import { parcel } from '../../fixtures/parcels';

vi.mock('../../../src/utils/notify', () => ({ notify: { success: vi.fn(), error: vi.fn() } }));

/** The stored parcel 7 the edit tests open. */
const P7: Parcel = parcel({
  id: 7, date: '2026-10-02', consignorName: 'Kumar Electricals', consignorPhone: '9811789012', consignorAddress: 'Chandni Chowk',
  fromCity: 'Surat', toCity: 'Pune', material: 'Steel Pipes,Rice Bags,Cement Bags', noOfPackage: '3,4,1',
  freight: 400, hamali: 20, crossAmount: 30, otherCharges: 5, total: 465, amtPaid: 100, amtPending: 365, statusOfAmount: 1, parcelStatus: 2,
});

/** Fake parcel backend: POST/PUT compute the total like the server (+10) and keep what was saved. */
function mockParcels(members: { rows: typeof CUSTOMERS }) {
  const saved: Parcel[] = [];
  const build = (b: Record<string, number | string>, id: number, prev?: Parcel): Parcel => {
    const total = Number(b.freight) + Number(b.hamali) + Number(b.crossAmount) + Number(b.otherCharges) + 10;
    return { ...(b as unknown as Parcel), id, total, amtPending: total - Number(b.amtPaid), parcelStatus: prev?.parcelStatus ?? 1 };
  };
  api.get('/parcels/7', P7);
  api.post('/parcels', (req) => { const p = build(req.body as never, 90601); saved.push(p); return [201, p]; });
  api.put('/parcels/7', (req) => { const p = build(req.body as never, 7, P7); saved.push(p); return [200, p]; });
  // GET /lookup/customers?q= : names or phones containing q.
  api.get('/lookup/customers', (req) => {
    const q = String(req.params.q ?? '').toLowerCase();
    return [200, members.rows.filter((c) => c.name.toLowerCase().includes(q) || c.phone.includes(q)).map((c) => ({ value: c.id, label: c.name }))];
  });
  return saved;
}

let saved: Parcel[];
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 10, 21, 12));
  vi.clearAllMocks();
  saved = mockParcels(mockMasters().members);
});
afterEach(() => vi.useRealTimers());

const routes = [
  { path: '/parcels/new', element: <ParcelFormPage /> },
  { path: '/parcels/:id/edit', element: <ParcelFormPage /> },
  { path: '/parcels', element: <div>PARCEL LIST</div> },
];
const openNew = async () => { renderRoutes(routes, '/parcels/new'); await screen.findAllByRole('option', { name: 'Steel Pipes' }); };
const form = () => screen.getByRole('form', { name: 'Parcel' });
const byPlaceholder = (text: string, index = 0) => within(form()).getAllByPlaceholderText(text)[index]!;
const type = (el: HTMLElement, text: string) => userEvent.type(el, text);

describe('ParcelFormPage (add)', () => {
  it('has the legacy header, three buttons and three sections', async () => {
    await openNew();
    expect(screen.getByRole('heading', { level: 1, name: 'Add Parcel' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add City' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add Material' })).toBeInTheDocument();
    // Add Member opens in a dialog (not a page change), so a half-filled parcel is not lost.
    expect(screen.getByRole('button', { name: 'Add Member' })).toBeInTheDocument();
    for (const h of ['Consignor Details', 'Consignee Details', 'Parcels Details']) {
      expect(screen.getByRole('heading', { level: 2, name: h })).toBeInTheDocument();
    }
  });

  it('uses placeholders as the only visible labels, in the legacy order', async () => {
    await openNew();
    expect(form().querySelectorAll('label')).toHaveLength(0);
    const placeholders = Array.from(form().querySelectorAll('input[placeholder]')).map((i) => i.getAttribute('placeholder'));
    expect(placeholders).toEqual([
      'Client Name..', 'Mobile1', 'Mobile2', 'DESTINATION', 'Invoice No',
      'Client Name', 'Mobile1', 'Mobile2',
      'No pkg', 'No pkg', 'No pkg',
      'Description', 'Weight', 'Freight Charges', 'Hamali', 'Service tax Rs.10',
      'Cross Charges', 'Other Charges', 'Total Amount', 'Amount Pending', 'Amount Paid',
    ]);
    expect(within(form()).getByRole('button', { name: 'Submit' })).toBeInTheDocument();
  });

  it('applies legacy input rules and defaults', async () => {
    await openNew();
    expect(byPlaceholder('Client Name..')).toBeRequired();
    expect(byPlaceholder('Client Name..')).toHaveFocus();
    expect(byPlaceholder('Client Name')).toBeRequired();
    for (const [ph, i] of [['Mobile1', 0], ['Mobile2', 0], ['Mobile1', 1], ['Mobile2', 1]] as const) {
      expect(byPlaceholder(ph, i)).toHaveAttribute('maxlength', '10');
      expect(byPlaceholder(ph, i)).toHaveAttribute('pattern', '[0-9]{10}');
    }
    for (const ph of ['Service tax Rs.10', 'Total Amount', 'Amount Pending']) expect(byPlaceholder(ph)).toHaveAttribute('readonly');
    // The fixed Rs.10 service charge (already part of the total) is shown, not left blank.
    expect(byPlaceholder('Service tax Rs.10')).toHaveValue(10);
    expect(byPlaceholder('Freight Charges')).toHaveAttribute('type', 'number');
    expect(screen.getByLabelText('Date')).toHaveValue('2026-11-21');
    expect(screen.getByLabelText('Consignor place')).toHaveValue('Belgaum');
    const to = screen.getByLabelText('Consignee place');
    expect(to).toHaveValue('');
    expect((to as HTMLSelectElement).options[0]!.text).toBe('Select a state...');
    const status = screen.getByLabelText('Status');
    expect(status).toBeRequired();
    expect(Array.from((status as HTMLSelectElement).options).map((o) => [o.value, o.text])).toEqual([['', 'Status Of Amt'], ['1', 'To Pay'], ['2', 'Paid']]);
    expect((screen.getByLabelText('Material 1') as HTMLSelectElement).options[0]!.text).toBe('Select Material');
  });

  it('calculates total = freight + hamali + cross + other + 10, blank until a charge is typed', async () => {
    await openNew();
    expect(byPlaceholder('Total Amount')).toHaveValue('');
    await type(byPlaceholder('Freight Charges'), '100');
    expect(byPlaceholder('Total Amount')).toHaveValue('110');
    await type(byPlaceholder('Hamali'), '20');
    await type(byPlaceholder('Cross Charges'), '5');
    await type(byPlaceholder('Other Charges'), '5');
    expect(byPlaceholder('Total Amount')).toHaveValue('140');
  });

  it('computes amount pending from the paid amount and colours it red when negative', async () => {
    await openNew();
    await type(byPlaceholder('Freight Charges'), '100');
    await type(byPlaceholder('Amount Paid'), '40');
    expect(byPlaceholder('Amount Pending')).toHaveValue('70');
    expect(byPlaceholder('Amount Pending')).toHaveClass('parcel-pending--ok');
    await userEvent.clear(byPlaceholder('Amount Paid'));
    await type(byPlaceholder('Amount Paid'), '200');
    expect(byPlaceholder('Amount Pending')).toHaveValue('-90');
    expect(byPlaceholder('Amount Pending')).toHaveClass('parcel-pending--bad');
    await userEvent.clear(byPlaceholder('Freight Charges'));
    await type(byPlaceholder('Freight Charges'), '300');
    expect(byPlaceholder('Amount Pending')).toHaveValue('110');
  });

  it('autofills consignor phones and address from a known customer (lookup, then GET /members/:id)', async () => {
    await openNew();
    await type(byPlaceholder('Client Name..'), 'Shree Ganesh Textiles');
    await vi.waitFor(() => expect(byPlaceholder('Mobile1', 0)).toHaveValue('9825012345'));
    expect(byPlaceholder('Mobile2', 0)).toHaveValue('9825054321');
    expect(byPlaceholder('DESTINATION')).toHaveValue('45, Ring Road, Near Sahara Darwaja Surat');
    expect(api.last('get', '/lookup/customers')?.params).toEqual({ q: 'Shree Ganesh Textiles' });
    expect(api.calls('get', '/members/1')).toHaveLength(1);
  });

  it('autofills consignee phones but leaves the place select alone', async () => {
    await openNew();
    await type(byPlaceholder('Client Name'), 'Patel Brothers Traders');
    await vi.waitFor(() => expect(byPlaceholder('Mobile1', 1)).toHaveValue('9898123456'));
    expect(screen.getByLabelText('Consignee place')).toHaveValue('');
  });

  it('does not autofill a partial name and keeps typing when the lookup fails', async () => {
    await openNew();
    await type(byPlaceholder('Client Name..'), 'Shree');
    await vi.waitFor(() => expect(api.calls('get', '/lookup/customers').length).toBeGreaterThan(0));
    expect(byPlaceholder('Mobile1', 0)).toHaveValue('');
    api.fail('get', '/lookup/customers', 500, 'boom');
    await type(byPlaceholder('Client Name'), 'X');
    expect(byPlaceholder('Client Name')).toHaveValue('X');
  });

  it('lists every member (distinct, oldest first) in the consignor and consignee datalist before anything is typed', async () => {
    await openNew();
    const list = byPlaceholder('Client Name..').getAttribute('list')!;
    expect(byPlaceholder('Client Name')).toHaveAttribute('list', list);
    const values = () => Array.from(document.getElementById(list)!.querySelectorAll('option')).map((o) => o.getAttribute('value'));
    const names = [...new Set([...CUSTOMERS].sort((a, b) => a.id - b.id).map((c) => c.name))];
    await vi.waitFor(() => expect(values()).toEqual(names));
    expect(api.calls('get', '/members')).toHaveLength(1);
    // Typing still asks /lookup (name or phone match) and keeps the full list.
    await type(byPlaceholder('Client Name..'), 'tra');
    await vi.waitFor(() => expect(api.calls('get', '/lookup/customers').length).toBeGreaterThan(0));
    expect(values()).toEqual(names);
  });

  it('lets Tab skip the read-only Service, Total and Pending fields', async () => {
    await openNew();
    byPlaceholder('Hamali').focus();
    await userEvent.tab();
    expect(byPlaceholder('Cross Charges')).toHaveFocus();
    byPlaceholder('Other Charges').focus();
    await userEvent.tab();
    expect(byPlaceholder('Amount Paid')).toHaveFocus();
    await userEvent.tab({ shift: true });
    expect(byPlaceholder('Other Charges')).toHaveFocus();
  });

  it('saves joined material/package slots, one destination for both place fields, then shows a blank form', async () => {
    await openNew();
    await type(byPlaceholder('Client Name..'), 'Consignor X');
    await type(byPlaceholder('Client Name'), 'Consignee Y');
    await userEvent.selectOptions(screen.getByLabelText('Consignee place'), 'Pune');
    await userEvent.selectOptions(screen.getByLabelText('Material 1'), 'Steel Pipes');
    await type(screen.getByLabelText('Packages 1'), '3');
    await userEvent.selectOptions(screen.getByLabelText('Material 2'), 'Rice Bags');
    await type(screen.getByLabelText('Packages 2'), '4');
    await type(byPlaceholder('Invoice No'), 'INV-9');
    await type(byPlaceholder('Freight Charges'), '500');
    await type(byPlaceholder('Amount Paid'), '100');
    await userEvent.selectOptions(screen.getByLabelText('Status'), 'To Pay');
    await userEvent.click(within(form()).getByRole('button', { name: 'Submit' }));
    await vi.waitFor(() => expect(notify.success).toHaveBeenCalledWith('Your Parcel Details Added Successfully'));
    expect(api.last('post', '/parcels')?.body).toEqual({
      date: '2026-11-21', consignorName: 'Consignor X', consignorPhone: '', consignorPhone1: '', consignorAddress: '', fromCity: 'Belgaum',
      consigneeName: 'Consignee Y', consigneePhone: '', consigneePhone1: '', toCity: 'Pune',
      invoice: 'INV-9', material: 'Steel Pipes,Rice Bags,', noOfPackage: '3,4,', description: '', weight: '',
      freight: 500, hamali: 0, crossAmount: 0, otherCharges: 0, amtPaid: 100, statusOfAmount: 1,
    });
    expect(saved[0]).toMatchObject({ total: 510, amtPending: 410 });
    expect(byPlaceholder('Client Name..')).toHaveValue('');
    expect(screen.queryByText('PARCEL LIST')).toBeNull();
  });

  it('does not submit without a consignor, consignee and status', async () => {
    await openNew();
    await userEvent.click(within(form()).getByRole('button', { name: 'Submit' }));
    await type(byPlaceholder('Client Name..'), 'Consignor X');
    await type(byPlaceholder('Client Name'), 'Consignee Y');
    await userEvent.click(within(form()).getByRole('button', { name: 'Submit' }));
    expect(api.calls('post', '/parcels')).toHaveLength(0);
    expect(notify.success).not.toHaveBeenCalled();
  });

  it('shows the backend validation message (422) and keeps the form', async () => {
    api.fail('post', '/parcels', 422, 'Validation failed', [{ path: 'body.material', message: 'Material is too long (max 100 characters including commas)' }]);
    await openNew();
    await type(byPlaceholder('Client Name..'), 'A');
    await type(byPlaceholder('Client Name'), 'B');
    await userEvent.selectOptions(screen.getByLabelText('Status'), 'Paid');
    await userEvent.click(within(form()).getByRole('button', { name: 'Submit' }));
    await vi.waitFor(() => expect(notify.error).toHaveBeenCalledWith('material: Material is too long (max 100 characters including commas)'));
    expect(byPlaceholder('Client Name..')).toHaveValue('A');
  });

  it('disables Submit while saving', async () => {
    api.pending('/parcels', 'post');
    await openNew();
    await type(byPlaceholder('Client Name..'), 'A');
    await type(byPlaceholder('Client Name'), 'B');
    await userEvent.selectOptions(screen.getByLabelText('Status'), 'Paid');
    await userEvent.click(within(form()).getByRole('button', { name: 'Submit' }));
    await vi.waitFor(() => expect(within(form()).getByRole('button', { name: 'Submit' })).toBeDisabled());
    expect(api.calls('post', '/parcels')).toHaveLength(1);
  });

  it('reports a failed save', async () => {
    api.fail('post', '/parcels', 500, 'Internal error');
    await openNew();
    await type(byPlaceholder('Client Name..'), 'A');
    await type(byPlaceholder('Client Name'), 'B');
    await userEvent.selectOptions(screen.getByLabelText('Status'), 'Paid');
    await userEvent.click(within(form()).getByRole('button', { name: 'Submit' }));
    await vi.waitFor(() => expect(notify.error).toHaveBeenCalledWith('Failed To Add Parcel Details.'));
  });
});

describe('Add City / Add Material modals', () => {
  it('adds a new city, announces it and offers it in both place selects', async () => {
    await openNew();
    await userEvent.click(screen.getByRole('button', { name: 'Add City' }));
    const dialog = screen.getByRole('dialog', { name: 'Add New City' });
    await type(within(dialog).getByLabelText('City name'), 'Hubli');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Add' }));
    await vi.waitFor(() => expect(notify.success).toHaveBeenCalledWith('Place Added Successfully'));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(within(screen.getByLabelText('Consignee place')).getByRole('option', { name: 'Hubli' })).toBeInTheDocument();
    expect(within(screen.getByLabelText('Consignor place')).getByRole('option', { name: 'Hubli' })).toBeInTheDocument();
  });

  it('says Place Already Exist for a duplicate city', async () => {
    await openNew();
    await userEvent.click(screen.getByRole('button', { name: 'Add City' }));
    api.fail('post', '/cities', 409, 'Place Already Exist');
    await type(screen.getByLabelText('City name'), 'surat');
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Add' }));
    await vi.waitFor(() => expect(notify.error).toHaveBeenCalledWith('Place Already Exist'));
    expect(api.last('post', '/cities')?.body).toEqual({ name: 'surat' });
  });

  it('keeps the form values while a modal adds something', async () => {
    await openNew();
    await type(byPlaceholder('Client Name..'), 'Keep Me');
    await userEvent.click(screen.getByRole('button', { name: 'Add City' }));
    await type(screen.getByLabelText('City name'), 'Hubli');
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Add' }));
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(byPlaceholder('Client Name..')).toHaveValue('Keep Me');
  });

  it('closes a modal with the close button', async () => {
    await openNew();
    await userEvent.click(screen.getByRole('button', { name: 'Add Material' }));
    expect(screen.getByRole('dialog', { name: 'Add New Material' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('validates and adds materials with the legacy messages', async () => {
    await openNew();
    await userEvent.click(screen.getByRole('button', { name: 'Add Material' }));
    const add = () => userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Add' }));
    await add();
    expect(notify.error).toHaveBeenCalledWith('Type Material Name');
    await type(screen.getByLabelText('Material name'), 'steel pipes');
    await add();
    await vi.waitFor(() => expect(notify.error).toHaveBeenCalledWith('Material Already Exist'));
    await userEvent.clear(screen.getByLabelText('Material name'));
    await type(screen.getByLabelText('Material name'), 'Jute Bags');
    await add();
    await vi.waitFor(() => expect(notify.success).toHaveBeenCalledWith('Material Added Successfully'));
    expect(api.last('post', '/materials')?.body).toEqual({ name: 'Jute Bags' });
    expect(api.calls('post', '/materials')).toHaveLength(1);
    expect(within(screen.getByLabelText('Material 3')).getByRole('option', { name: 'Jute Bags' })).toBeInTheDocument();
  });
});

describe('Add Member dialog', () => {
  const values = () => {
    const list = byPlaceholder('Client Name..').getAttribute('list')!;
    return Array.from(document.getElementById(list)!.querySelectorAll('option')).map((o) => o.getAttribute('value'));
  };

  it('adds a member without leaving the half-filled parcel and offers it at once to consignor and consignee', async () => {
    await openNew();
    await type(byPlaceholder('Client Name..'), 'Half Filled');
    await type(byPlaceholder('Freight Charges'), '100');
    await userEvent.click(screen.getByRole('button', { name: 'Add Member' }));
    const dialog = screen.getByRole('dialog', { name: 'Add Customer' });
    expect(within(dialog).getByLabelText('Full Name')).toHaveFocus();
    await type(within(dialog).getByLabelText('Full Name'), 'New Member Co');
    await type(within(dialog).getByLabelText('Phone number'), '9000000001');
    await type(within(dialog).getByLabelText('Landmark'), 'Market Yard');
    await type(within(dialog).getByLabelText('City'), 'Hubli');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Submit' }));
    await vi.waitFor(() => expect(notify.success).toHaveBeenCalledWith('Member Added Successfully..'));
    expect(api.last('post', '/members')?.body).toEqual({ name: 'New Member Co', phone: '9000000001', phone1: '', email: '', landmark: 'Market Yard', city: 'Hubli' });
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await vi.waitFor(() => expect(values()).toContain('New Member Co'));
    expect(byPlaceholder('Client Name..')).toHaveValue('Half Filled');
    expect(byPlaceholder('Total Amount')).toHaveValue('110');
    // Picking it in the consignee field fills its phone like any other member.
    await type(byPlaceholder('Client Name'), 'New Member Co');
    await vi.waitFor(() => expect(byPlaceholder('Mobile1', 1)).toHaveValue('9000000001'));
  });

  it('keeps the dialog open with the backend message when the member cannot be saved', async () => {
    await openNew();
    api.fail('post', '/members', 422, 'Full Name is required');
    await userEvent.click(screen.getByRole('button', { name: 'Add Member' }));
    const dialog = screen.getByRole('dialog', { name: 'Add Customer' });
    await type(within(dialog).getByLabelText('Full Name'), 'X');
    await type(within(dialog).getByLabelText('Landmark'), 'Y');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Submit' }));
    await vi.waitFor(() => expect(notify.error).toHaveBeenCalledWith('Full Name is required'));
    expect(screen.getByRole('dialog', { name: 'Add Customer' })).toBeInTheDocument();
  });

  it('closes with the close button without saving', async () => {
    await openNew();
    await userEvent.click(screen.getByRole('button', { name: 'Add Member' }));
    await userEvent.click(within(screen.getByRole('dialog', { name: 'Add Customer' })).getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(api.calls('post', '/members')).toHaveLength(0);
  });
});

describe('ParcelFormPage (update)', () => {
  const openEdit = async (id = 7) => {
    renderRoutes(routes, `/parcels/${id}/edit`);
    await screen.findByRole('heading', { level: 1, name: 'Update Parcel Details' });
  };

  it('shows the update layout without Add City / Add Material and with the update placeholders', async () => {
    await openEdit();
    expect(screen.queryByRole('button', { name: 'Add City' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Add Material' })).toBeNull();
    expect(byPlaceholder('Address')).toBeInTheDocument();
    expect(byPlaceholder('Service charge Rs.10')).toBeInTheDocument();
    expect(byPlaceholder('Service charge Rs.10')).toHaveValue(10);
    expect(within(form()).getByRole('button', { name: 'Update' })).toBeInTheDocument();
    expect(screen.getByLabelText('Date')).toBeRequired();
  });

  it('prefills every field from the stored parcel', async () => {
    const p = P7;
    await openEdit();
    expect(byPlaceholder('Client Name..')).toHaveValue(p.consignorName);
    expect(byPlaceholder('Mobile1', 0)).toHaveValue(p.consignorPhone);
    expect(byPlaceholder('Address')).toHaveValue(p.consignorAddress);
    expect(screen.getByLabelText('Consignor place')).toHaveValue(p.fromCity);
    expect(screen.getByLabelText('Consignee place')).toHaveValue(p.toCity);
    expect(screen.getByLabelText('Date')).toHaveValue(p.date);
    const [m1, m2, m3] = p.material.split(',');
    expect(screen.getByLabelText('Material 1')).toHaveValue(m1);
    expect(screen.getByLabelText('Material 2')).toHaveValue(m2);
    expect(screen.getByLabelText('Material 3')).toHaveValue(m3);
    expect(byPlaceholder('Total Amount')).toHaveValue(String(p.total));
    expect(byPlaceholder('Amount Pending')).toHaveValue(String(p.amtPending));
    expect(byPlaceholder('Amount Paid')).toHaveValue(String(p.amtPaid));
    expect(screen.getByLabelText('Status')).toHaveValue(String(p.statusOfAmount));
    const status = screen.getByLabelText('Status') as HTMLSelectElement;
    expect(Array.from(status.options).map((o) => o.text)).toEqual(['To Pay', 'Paid']);
  });

  it('updates the parcel and returns to the list with the legacy message', async () => {
    await openEdit();
    const freight = byPlaceholder('Freight Charges');
    await userEvent.clear(freight);
    await type(freight, '1000');
    await userEvent.click(within(form()).getByRole('button', { name: 'Update' }));
    await vi.waitFor(() => expect(notify.success).toHaveBeenCalledWith('Parcel Data Updated Successfully.'));
    expect(await screen.findByText('PARCEL LIST')).toBeInTheDocument();
    expect(api.last('put', '/parcels/7')?.body).toMatchObject({ freight: 1000, hamali: 20, crossAmount: 30, otherCharges: 5, material: 'Steel Pipes,Rice Bags,Cement Bags', statusOfAmount: 1 });
    expect(saved[0]!.total).toBe(1000 + 20 + 30 + 5 + 10);
  });

  it('reports an update error', async () => {
    api.fail('put', '/parcels/7', 500, 'Internal error');
    await openEdit();
    await userEvent.click(within(form()).getByRole('button', { name: 'Update' }));
    await vi.waitFor(() => expect(notify.error).toHaveBeenCalledWith('Error while Updating data'));
    expect(screen.queryByText('PARCEL LIST')).toBeNull();
  });

  it('Back returns to the list without saving', async () => {
    await openEdit();
    await userEvent.click(screen.getByRole('link', { name: 'Back' }));
    expect(await screen.findByText('PARCEL LIST')).toBeInTheDocument();
  });

  it('shows not found for an unknown parcel', async () => {
    api.fail('get', '/parcels/99999', 404, 'Parcel not found');
    renderRoutes(routes, '/parcels/99999/edit');
    expect(await screen.findByText(/parcel not found/i)).toBeInTheDocument();
  });

  it('shows a loading state, then the backend message when the parcel cannot be loaded', async () => {
    api.pending('/parcels/8');
    const { unmount } = renderRoutes(routes, '/parcels/8/edit');
    expect(await screen.findByRole('status', { name: 'Loading parcel' })).toBeInTheDocument();
    unmount();
    api.fail('get', '/parcels/9', 500, 'Database unavailable');
    renderRoutes(routes, '/parcels/9/edit');
    expect(await screen.findByText('Database unavailable')).toBeInTheDocument();
  });
});
