import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TripsheetNewPage } from '../../../src/features/tripsheets/pages/TripsheetNewPage';
import { notify } from '../../../src/utils/notify';
import { renderPage } from '../renderPage';
import { api } from '../../helpers/mockApi';
import { PARCELS, VEHICLES, parcel } from '../../fixtures/parcels';

vi.mock('../../../src/utils/notify', () => ({ notify: { success: vi.fn(), error: vi.fn() } }));

const DRIVERS = [{ id: 1, name: 'Ramesh' }, { id: 2, name: 'Suresh' }];
const HAMALI = [{ id: 11, name: 'Ganesh' }, { id: 12, name: 'Bassu' }];

/** The pickers' lists: drivers by `q`, employees by `q` and `position` (the position filter is asserted by the tests). */
function mockPeople() {
  const by = (list: { id: number; name: string }[], q: unknown) => list.filter((x) => x.name.toLowerCase().includes(String(q ?? '').toLowerCase()));
  api.get('/tripsheets/drivers', (req) => [200, by(DRIVERS, req.params.q)]);
  api.get('/tripsheets/employees', (req) => [200, by(HAMALI, req.params.q)]);
}

/** Opens a picker and clicks the named person in its list. */
async function pick(label: string, name: string) {
  await userEvent.click(screen.getByRole('combobox', { name: label }));
  await userEvent.click(await screen.findByRole('option', { name }));
}

/** GET /tripsheets/unassigned serves `free`; POST /tripsheets moves the ticked ids out of it. */
function mockAssign() {
  const state = { free: PARCELS.filter((p) => p.parcelStatus === 1) };
  mockPeople();
  api.get('/vehicles/available', VEHICLES);
  api.get('/tripsheets/unassigned', () => [200, state.free]);
  api.post('/tripsheets', (req) => {
    const ids = (req.body as { parcelIds: number[] }).parcelIds;
    const assigned = ids.filter((id) => state.free.some((p) => p.id === id));
    state.free = state.free.filter((p) => !assigned.includes(p.id));
    return [201, { assigned, skipped: ids.filter((id) => !assigned.includes(id)) }];
  });
  return state;
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 10, 21, 12));
  vi.clearAllMocks();
});
afterEach(() => vi.useRealTimers());

const bodyRows = () => within(screen.getByRole('table')).getAllByRole('row').slice(1);

async function fill(vehicleId = '1') {
  await userEvent.selectOptions(screen.getByLabelText('Select Vehicle'), vehicleId);
  await pick('Driver Name', 'Ramesh');
  await userEvent.type(screen.getByPlaceholderText('Diesel Charges'), '3000');
  await userEvent.type(screen.getByPlaceholderText('hamali Charges'), '500');
}

describe('TripsheetNewPage (add_tripsheet)', () => {
  it('has the legacy heading, placeholders, today date and three buttons', async () => {
    mockAssign();
    renderPage(<TripsheetNewPage />);
    expect(screen.getByRole('heading', { level: 1, name: 'Assign Parcels To Vehicle' })).toBeInTheDocument();
    for (const ph of ['Driver Name', 'hamali Name1', 'hamali Name2', 'Diesel Charges', 'Toll Charges', 'hamali Charges']) {
      expect(screen.getByPlaceholderText(ph)).toBeInTheDocument();
    }
    expect(screen.getByRole('combobox', { name: 'Driver Name' })).toBeInTheDocument();
    // Every trip field has a visible label, so the boxes line up under the same kind of heading as Vehicle.
    for (const l of ['Vehicle', 'Driver Name', 'Hamali Name 1', 'Hamali Name 2', 'Diesel Charges', 'Toll Charges', 'Hamali Charges', 'Trip date']) {
      expect(screen.getByText(l, { selector: 'label' })).toBeInTheDocument();
    }
    expect(screen.getByPlaceholderText('Toll Charges')).not.toBeRequired();
    expect(screen.getByLabelText('Trip date')).toHaveValue('2026-11-21');
    expect(screen.getByRole('button', { name: 'Assign' })).toHaveAttribute('type', 'submit');
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveAttribute('type', 'reset');
    const print = screen.getByRole('link', { name: 'Print' });
    expect(print).toHaveAttribute('href', '/tripsheets/print');
    expect(print).toHaveAttribute('target', '_blank');
    await screen.findByRole('checkbox', { name: 'Select 103' });
  });

  it('lists the available vehicles (GET /vehicles/available) as "number:type" after Select Vehicle', async () => {
    mockAssign();
    renderPage(<TripsheetNewPage />);
    const select = screen.getByLabelText('Select Vehicle');
    await within(select).findByRole('option', { name: 'MH12AB1234:Tempo' });
    expect(within(select).getAllByRole('option').map((o) => o.textContent)).toEqual(['Select Vehicle', 'MH12AB1234:Tempo', 'KA22D4953:BADA DOST']);
  });

  it('shows the 14 legacy columns and the unassigned parcels from the server, with paid / to-pay split', async () => {
    mockAssign();
    renderPage(<TripsheetNewPage />);
    await screen.findByRole('checkbox', { name: 'Select 103' });
    expect(within(screen.getByRole('table')).getAllByRole('columnheader').map((th) => th.textContent)).toEqual([
      'LR NO', 'Parcel Date', 'Material', 'No Of Pkgs', 'Weight', 'Consigner', 'Consignee', 'From Address', 'To Address',
      'Total Amt', 'Total Amt Paid', 'Total Amt To Pay', 'Status Of Amt', 'Action',
    ]);
    expect(bodyRows()).toHaveLength(2);
    const toPay = within(screen.getByRole('checkbox', { name: 'Select 103' }).closest('tr')!).getAllByRole('cell');
    expect(toPay[0]).toHaveTextContent('103');
    expect(toPay[10]).toHaveTextContent('0');
    expect(toPay[11]).toHaveTextContent('560');
    expect(toPay[12]).toHaveTextContent('To Pay');
    const paid = within(screen.getByRole('checkbox', { name: 'Select 102' }).closest('tr')!).getAllByRole('cell');
    expect(paid[10]).toHaveTextContent('910');
    expect(paid[11]).toHaveTextContent('0');
    expect(paid[12]).toHaveTextContent('Paid');
    expect(screen.queryByRole('checkbox', { name: 'Select 101' })).toBeNull();
  });

  it('refuses to assign with nothing ticked', async () => {
    mockAssign();
    renderPage(<TripsheetNewPage />);
    await screen.findByRole('option', { name: 'MH12AB1234:Tempo' });
    await fill();
    await userEvent.click(screen.getByRole('button', { name: 'Assign' }));
    expect(notify.error).toHaveBeenCalledWith('Please select at least one parcel');
    expect(api.calls('post', '/tripsheets')).toHaveLength(0);
  });

  it('assigns all ticked parcels in one POST with ONE message, then reloads without them and with a clean form', async () => {
    mockAssign();
    renderPage(<TripsheetNewPage />);
    await screen.findByRole('option', { name: 'MH12AB1234:Tempo' });
    await userEvent.click(await screen.findByRole('checkbox', { name: 'Select 103' }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select 102' }));
    await fill();
    await pick('hamali Name1', 'Ganesh');
    await userEvent.click(screen.getByRole('button', { name: 'Assign' }));
    await waitFor(() => expect(screen.queryByRole('checkbox', { name: 'Select 103' })).toBeNull());
    expect(api.calls('post', '/tripsheets')).toHaveLength(1);
    expect(api.last('post', '/tripsheets')?.body).toEqual({
      vehicleId: 1, parcelIds: [103, 102], assignedDate: '2026-11-21', driverName: 'Ramesh', hamali1: 'Ganesh', hamali2: '',
      diesel: 3000, toll: 0, hamaliCharge: 500,
    });
    expect(notify.success).toHaveBeenCalledTimes(1);
    expect(notify.success).toHaveBeenCalledWith('Parcel Assigned To Trip..');
    expect(screen.queryByRole('checkbox', { name: 'Select 102' })).toBeNull();
    expect(screen.getByPlaceholderText('Driver Name')).toHaveValue('');
    expect(api.calls('get', '/tripsheets/unassigned')).toHaveLength(2);
  });

  it('driver and hamali are picked from the lists (typing searches); hamali asks only for the Hamal position and never repeats', async () => {
    mockAssign();
    renderPage(<TripsheetNewPage />);
    await screen.findByRole('option', { name: 'MH12AB1234:Tempo' });
    const driver = screen.getByRole('combobox', { name: 'Driver Name' });
    await userEvent.type(driver, 'sur');
    expect(await screen.findByRole('option', { name: 'Suresh' })).toBeInTheDocument();
    // The list narrows once typing pauses and the server answers.
    await waitFor(() => expect(screen.queryByRole('option', { name: 'Ramesh' })).toBeNull());
    expect(api.calls('get', '/tripsheets/drivers').some((c) => c.params.q === 'sur')).toBe(true);
    await userEvent.click(screen.getByRole('option', { name: 'Suresh' }));
    expect(driver).toHaveValue('Suresh');

    await pick('hamali Name1', 'Ganesh');
    expect(api.calls('get', '/tripsheets/employees').every((c) => c.params.position === 'hamal')).toBe(true);
    await userEvent.click(screen.getByRole('combobox', { name: 'hamali Name2' }));
    expect(await screen.findByRole('option', { name: 'Bassu' })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'Ganesh' })).toBeNull();
  });

  it('refuses to assign without a driver chosen from the list, even if text was typed', async () => {
    mockAssign();
    renderPage(<TripsheetNewPage />);
    await screen.findByRole('option', { name: 'MH12AB1234:Tempo' });
    await userEvent.click(await screen.findByRole('checkbox', { name: 'Select 103' }));
    await userEvent.selectOptions(screen.getByLabelText('Select Vehicle'), '1');
    await userEvent.type(screen.getByRole('combobox', { name: 'Driver Name' }), 'Somebody Else');
    await userEvent.type(screen.getByPlaceholderText('Diesel Charges'), '3000');
    await userEvent.type(screen.getByPlaceholderText('hamali Charges'), '500');
    await userEvent.click(screen.getByRole('button', { name: 'Assign' }));
    expect(notify.error).toHaveBeenCalledWith('Please select the driver from the list');
    expect(api.calls('post', '/tripsheets')).toHaveLength(0);
  });

  it('says so when every ticked parcel was already on a trip (skipped by the backend)', async () => {
    mockAssign();
    api.post('/tripsheets', { assigned: [], skipped: [103] }, 201);
    renderPage(<TripsheetNewPage />);
    await screen.findByRole('option', { name: 'MH12AB1234:Tempo' });
    await userEvent.click(await screen.findByRole('checkbox', { name: 'Select 103' }));
    await fill();
    await userEvent.click(screen.getByRole('button', { name: 'Assign' }));
    await waitFor(() => expect(notify.error).toHaveBeenCalledWith('The selected parcels are already on a trip'));
    expect(notify.success).not.toHaveBeenCalled();
  });

  it('shows the backend message when the assign fails and disables Assign while it runs', async () => {
    mockAssign();
    api.fail('post', '/tripsheets', 422, 'Validation failed', [{ path: 'body.diesel', message: 'Diesel is too large (max 10 characters)' }]);
    renderPage(<TripsheetNewPage />);
    await screen.findByRole('option', { name: 'MH12AB1234:Tempo' });
    await userEvent.click(await screen.findByRole('checkbox', { name: 'Select 103' }));
    await fill();
    await userEvent.click(screen.getByRole('button', { name: 'Assign' }));
    await waitFor(() => expect(notify.error).toHaveBeenCalledWith('diesel: Diesel is too large (max 10 characters)'));
    api.pending('/tripsheets', 'post');
    await userEvent.click(screen.getByRole('button', { name: 'Assign' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Assign' })).toBeDisabled());
  });

  it('shows the load error with Retry', async () => {
    mockAssign();
    api.fail('get', '/tripsheets/unassigned', 500, 'Database unavailable');
    renderPage(<TripsheetNewPage />);
    expect(await screen.findByText('Database unavailable')).toBeInTheDocument();
    mockAssign();
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByRole('checkbox', { name: 'Select 103' })).toBeInTheDocument();
  });

  describe('To Address list and comma separated LR numbers tick parcels automatically', () => {
    /** Unassigned parcels in three cities (newest first, as GET /tripsheets/unassigned returns them). */
    const FREE = [
      parcel({ id: 90610, toCity: 'KITTUR' }),
      parcel({ id: 90609, toCity: 'BAILHONGAL' }),
      parcel({ id: 90605, toCity: ' kittur ' }),
      parcel({ id: 90603, toCity: 'SAVADATTI' }),
      parcel({ id: 90601, toCity: 'KITTUR' }),
    ];
    const mockFree = () => {
      mockPeople();
      api.get('/vehicles/available', VEHICLES);
      api.get('/tripsheets/unassigned', FREE);
      api.post('/tripsheets', (req) => [201, { assigned: (req.body as { parcelIds: number[] }).parcelIds, skipped: [] }]);
    };
    const box = (id: number) => screen.getByRole('checkbox', { name: `Select ${id}` });
    const shownIds = () => bodyRows().map((r) => Number(within(r).getAllByRole('cell')[0]!.textContent));
    const checkedIds = () => screen.queryAllByRole('checkbox', { checked: true }).map((c) => Number((c as HTMLInputElement).value));
    const cityList = () => screen.getByLabelText('Select To Address');
    const lrBox = () => screen.getByLabelText('Enter LR No (comma separated)');
    const ready = async () => { mockFree(); renderPage(<TripsheetNewPage />); await screen.findByRole('checkbox', { name: 'Select 90610' }); };

    it('lists the To Address cities (sorted, merged by trimmed upper case) in a multi-select and keeps every parcel in the table', async () => {
      await ready();
      expect(cityList()).toHaveAttribute('multiple');
      expect(within(cityList()).getAllByRole('option').map((o) => o.textContent)).toEqual(['BAILHONGAL', 'KITTUR', 'SAVADATTI']);
      expect(shownIds()).toEqual([90610, 90609, 90605, 90603, 90601]);
    });

    it('picking a city ticks all its parcels; picking more cities adds; un-picking takes only that city back', async () => {
      await ready();
      await userEvent.selectOptions(cityList(), 'KITTUR');
      expect(checkedIds()).toEqual([90610, 90605, 90601]);
      await userEvent.selectOptions(cityList(), 'SAVADATTI');
      expect(checkedIds()).toEqual([90610, 90605, 90603, 90601]);
      expect(screen.getByText('4 parcels selected')).toBeInTheDocument();
      expect(screen.getByLabelText('Selected LR No (4): 90610, 90605, 90603, 90601')).toBeInTheDocument();
      await userEvent.deselectOptions(cityList(), 'KITTUR');
      expect(checkedIds()).toEqual([90603]);
      expect(shownIds()).toHaveLength(5);
    });

    it('a parcel ticked by hand stays ticked after another city is picked, and can still be unticked', async () => {
      await ready();
      await userEvent.click(box(90609));
      await userEvent.selectOptions(cityList(), 'KITTUR');
      expect(checkedIds()).toEqual([90610, 90609, 90605, 90601]);
      await userEvent.click(box(90605));
      expect(checkedIds()).toEqual([90610, 90609, 90601]);
    });

    it('typing LR numbers separated by commas ticks those parcels as you type (spaces ignored) and names unknown ones', async () => {
      await ready();
      await userEvent.type(lrBox(), '90601, 90603 ,90610,, 99999, abc');
      expect(checkedIds()).toEqual([90610, 90603, 90601]);
      expect(screen.getByRole('status', { name: 'LR check result' })).toHaveTextContent('Not in the unassigned list: 99999, abc');
      // Manual ticks keep working with the typed ones.
      await userEvent.click(box(90609));
      expect(checkedIds()).toEqual([90610, 90609, 90603, 90601]);
    });

    it('deleting an LR number from the box unticks it again, but not parcels ticked by a city or by hand', async () => {
      await ready();
      await userEvent.selectOptions(cityList(), 'SAVADATTI');
      await userEvent.type(lrBox(), '90603,90609');
      expect(checkedIds()).toEqual([90609, 90603]);
      await userEvent.clear(lrBox());
      expect(checkedIds()).toEqual([90603]);
    });

    it('Enter in the LR box does not submit the form', async () => {
      await ready();
      await userEvent.type(lrBox(), '90609{Enter}');
      expect(checkedIds()).toEqual([90609]);
      expect(api.calls('post', '/tripsheets')).toHaveLength(0);
    });

    it('assigns every ticked parcel (city + LR + manual) in one POST, then clears the ticks', async () => {
      await ready();
      await userEvent.selectOptions(cityList(), 'SAVADATTI');
      await userEvent.type(lrBox(), '90601');
      await userEvent.click(box(90609));
      await fill();
      await userEvent.click(screen.getByRole('button', { name: 'Assign' }));
      await waitFor(() => expect(notify.success).toHaveBeenCalledWith('Parcel Assigned To Trip..'));
      expect(api.last('post', '/tripsheets')?.body).toMatchObject({ vehicleId: 1, parcelIds: [90609, 90603, 90601] });
      await waitFor(() => expect(screen.getByPlaceholderText('Driver Name')).toHaveValue(''));
      expect(checkedIds()).toEqual([]);
      expect(lrBox()).toHaveValue('');
    });

    it('Cancel (reset) clears the ticks, the picked cities and the LR box', async () => {
      await ready();
      await userEvent.type(lrBox(), '90601');
      await userEvent.selectOptions(cityList(), 'KITTUR');
      await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
      expect(checkedIds()).toEqual([]);
      expect(within(cityList()).queryAllByRole('option', { selected: true })).toHaveLength(0);
      expect(lrBox()).toHaveValue('');
    });
  });
});
