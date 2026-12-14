/** Small test-owned fixtures for vehicles, employees, attendance, advances, salary and SMS (shapes = backend JSON). */
import type { Vehicle, VehicleType } from '../../src/types/vehicle';
import type { Advance, Employee, SalaryRecord } from '../../src/types/hr';
import type { SmsLog } from '../../src/types/sms';
import { api } from '../helpers/mockApi';
import { DEPARTMENTS, POSITIONS } from './masters';

export const VEHICLE_TYPES: VehicleType[] = ['Tempo', '407', 'DOST', 'BADA DOST', 'TATA ULTRA', '408', 'bike'].map((name, i) => ({ id: i + 1, name }));

const vehicle = (id: number, vehicleNo: string, rest: Partial<Vehicle> = {}): Vehicle => ({
  id, vehicleNo, chesisNo: `MA3EWDE1S0010000${id}`, ownerName: 'Owner', type: 'Tempo', brand: 'Tata', mobile: '9825012345', capacity: '1 Ton',
  rcBook: `${id}-rc.pdf`, license: `${id}-lic.pdf`, insurance: `${id}-ins.pdf`, puc: `${id}-puc.pdf`,
  registerDate: '2022-04-12', availableStatus: 1, rcEx: '2027-06-30', licenseEx: '2027-03-15', insuranceEx: '2027-02-10', pucEx: '2027-01-20',
  ...rest,
});

export const VEHICLES: Vehicle[] = [
  vehicle(1, 'MH12AB1234', { ownerName: 'Ramesh Patel' }),
  vehicle(2, 'MH12CD5678', { ownerName: 'Suresh Yadav', type: '407', capacity: '2.5 Ton', registerDate: '2021-08-03', mobile: '9898123456' }),
  vehicle(3, 'MH04EF9012', { ownerName: 'Imran Shaikh', type: 'DOST', brand: 'Ashok Leyland', registerDate: '2023-01-19', availableStatus: 2 }),
  vehicle(4, 'KA22KL1122', { ownerName: 'Bhanwar Lal', type: 'TATA ULTRA', registerDate: '2023-05-17', insurance: '' }),
];

const emp = (id: number, fname: string, lname: string, departmentId: number, positionId: number, rest: Partial<Employee> = {}): Employee => ({
  id, fname, lname, address: 'Ahmedabad, Gujarat', email: `${fname.toLowerCase()}@example.com`, dob: '1985-03-0' + String(id), contactNumber: `98250123${String(id).padStart(2, '0')}`,
  joinDate: '2020-01-01', monthlySalary: 15000 + id * 100, departmentId, positionId, pan: `pan-${id}.pdf`, licence: '', username: '', login: null,
  departmentName: DEPARTMENTS.find((d) => d.id === departmentId)!.name, positionName: POSITIONS.find((p) => p.id === positionId)!.name,
  ...rest,
});

export const EMPLOYEES: Employee[] = [
  emp(1, 'Ramesh', 'Patel', 1, 1, { joinDate: '2019-04-01', licence: 'lic-1.pdf' }),
  emp(2, 'Suresh', 'Yadav', 1, 1, { joinDate: '2020-07-15' }),
  emp(3, 'Imran', 'Shaikh', 1, 1, { joinDate: '2021-01-10' }),
  emp(4, 'Raju', 'Thakor', 1, 2, { joinDate: '2022-03-01', pan: '' }),
];

export const ADVANCES: Advance[] = [
  { id: 1, employeeId: 1, employeeName: 'Ramesh Patel', amount: 2000, purpose: 'Medical', date: '2026-10-10', status: 1 },
  { id: 4, employeeId: 1, employeeName: 'Ramesh Patel', amount: 1500, purpose: 'Family function', date: '2026-11-05', status: 0 },
  { id: 5, employeeId: 4, employeeName: 'Raju Thakor', amount: 800, purpose: 'Rent', date: '2026-11-12', status: 0 },
];

export const SALARIES: SalaryRecord[] = [
  { id: 2, employeeId: 1, employeeName: 'Ramesh Patel', from: '2026-11-01', to: '2026-11-10', total: 100, givenDate: '2026-11-12', status: 'Paid' },
  { id: 1, employeeId: 1, employeeName: 'Ramesh Patel', from: '2026-10-01', to: '2026-10-31', total: 9800, givenDate: '2026-11-01', status: 'Paid' },
];

const sms = (id: number, rest: Partial<SmsLog>): SmsLog => ({ id, fromPhone: '', toPhone: '', groupId: null, groupName: '', parcelId: null, sms: '', date: '', type: 'all', ...rest });
export const SENT_SMS: SmsLog[] = [
  sms(1, { toPhone: '9825012345', sms: 'Diwali greetings', date: '2026-11-12 16:05:00', type: 'all' }),
  sms(2, { toPhone: '9898123456', sms: 'Diwali greetings', date: '2026-11-12 16:05:00', type: 'all' }),
  sms(3, { toPhone: '9825012345', groupId: 1, groupName: 'Surat Textile Parties', sms: 'Payment reminder', date: '2026-11-05 09:15:00', type: 'group' }),
  sms(4, { toPhone: '9898123456', groupId: 1, groupName: 'Surat Textile Parties', sms: 'Payment reminder', date: '2026-11-05 09:15:00', type: 'group' }),
  sms(5, { fromPhone: '9825012345', toPhone: '9898123456', parcelId: 1, sms: 'Dispatched', date: '2026-11-18 10:30:00', type: 'specific' }),
];

/** Reads a multipart (FormData) or JSON request body as a plain object of strings. */
export function formFields(body: unknown): Record<string, string> {
  if (body instanceof FormData) {
    const out: Record<string, string> = {};
    body.forEach((v, k) => { out[k] = typeof v === 'string' ? v : `file:${(v as File).name}`; });
    return out;
  }
  return Object.fromEntries(Object.entries(body as Record<string, unknown>).map(([k, v]) => [k, String(v)]));
}

/** GET /employees (filter by join date as the backend does), GET /employees/:id, POST/PUT/DELETE. Returns live state. */
export function mockEmployees(seed: Employee[] = EMPLOYEES) {
  const state = { rows: structuredClone(seed) };
  const idOf = (url: string) => Number(url.split('/')[2]);
  const build = (f: Record<string, string>, id: number, prev?: Employee): Employee => {
    const departmentId = Number(f.departmentId);
    const positionId = Number(f.positionId);
    return {
      id, fname: f.fname!, lname: f.lname!, address: f.address!, email: f.email ?? '', dob: f.dob!, contactNumber: f.contactNumber ?? '',
      joinDate: f.joinDate!, monthlySalary: Number(f.monthlySalary), departmentId, positionId,
      pan: f.pan ? `stored-${f.pan.replace('file:', '')}` : prev?.pan ?? '', licence: f.licence ? `stored-${f.licence.replace('file:', '')}` : prev?.licence ?? '',
      username: prev?.username ?? '',
      login: f.loginRole ? { username: f.loginUsername!, role: f.loginRole as 'driver' } : f.loginRole === '' ? null : prev?.login ?? null,
      departmentName: DEPARTMENTS.find((d) => d.id === departmentId)?.name ?? '', positionName: POSITIONS.find((p) => p.id === positionId)?.name ?? '',
    };
  };
  api.get('/employees', (req) => {
    const { from, to } = req.params as { from?: string; to?: string };
    return [200, state.rows.filter((e) => (!from || e.joinDate >= from) && (!to || e.joinDate <= to))];
  });
  api.get(/^\/employees\/\d+$/, (req) => {
    const row = state.rows.find((e) => e.id === idOf(req.url));
    return row ? [200, row] : [404, { error: { code: 'NOT_FOUND', message: 'Employee not found' } }];
  });
  api.post('/employees', (req) => {
    const row = build(formFields(req.body), Math.max(0, ...state.rows.map((e) => e.id)) + 1);
    state.rows.push(row);
    return [201, row];
  });
  api.put(/^\/employees\/\d+$/, (req) => {
    const id = idOf(req.url);
    const row = build(formFields(req.body), id, state.rows.find((e) => e.id === id));
    state.rows = state.rows.map((e) => (e.id === id ? row : e));
    return [200, row];
  });
  api.delete(/^\/employees\/\d+$/, (req) => {
    state.rows = state.rows.filter((e) => e.id !== idOf(req.url));
    return [204];
  });
  return state;
}
