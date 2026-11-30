/** Small test-owned master fixtures (shapes = backend JSON). Use with api.resource(...) / mockMasters(). */
import type { Customer, Department, Group, Material, Position } from '../../src/types/masters';
import { api } from '../helpers/mockApi';

export const CUSTOMERS: Customer[] = [
  {
    id: 1,
    name: 'Shree Ganesh Textiles',
    phone: '9825012345',
    phone1: '9825054321',
    email: 'accounts@shreeganesh.example',
    landmark: '45, Ring Road, Near Sahara Darwaja',
    city: 'Surat',
    state: '',
    pincode: ''
  },
  {
    id: 2,
    name: 'Patel Brothers Traders',
    phone: '9898123456',
    phone1: '',
    email: 'patel.traders@example.com',
    landmark: '12, Relief Road',
    city: 'Ahmedabad',
    state: '',
    pincode: ''
  },
  {
    id: 3,
    name: 'Jai Ambe Steel Corporation',
    phone: '9979234567',
    phone1: '9979765432',
    email: '',
    landmark: 'GIDC Estate, Plot 88, Makarpura',
    city: 'Vadodara',
    state: '',
    pincode: ''
  },
  {
    id: 4,
    name: 'Mahalaxmi Agro Foods',
    phone: '9427345678',
    phone1: '',
    email: '',
    landmark: 'Yard Road, Gondal Chowk',
    city: 'Rajkot',
    state: '',
    pincode: ''
  },
  {
    id: 5,
    name: 'Sai Krupa Enterprises',
    phone: '9820456789',
    phone1: '9820987654',
    email: 'saikrupa@example.com',
    landmark: 'Shop 7, APMC Market, Vashi',
    city: 'Mumbai',
    state: '',
    pincode: ''
  },
  {
    id: 6,
    name: 'Deshmukh Auto Parts',
    phone: '9890567890',
    phone1: '',
    email: '',
    landmark: '23, Bhosari MIDC',
    city: 'Pune',
    state: '',
    pincode: ''
  },
  {
    id: 7,
    name: 'Rathore Marble House',
    phone: '9414678901',
    phone1: '',
    email: '',
    landmark: 'Makrana Road, Kishangarh',
    city: 'Jaipur',
    state: '',
    pincode: ''
  },
  {
    id: 8,
    name: 'Kumar Electricals',
    phone: '9811789012',
    phone1: '9811210987',
    email: '',
    landmark: 'Lajpat Rai Market, Chandni Chowk',
    city: 'Delhi',
    state: '',
    pincode: ''
  },
  {
    id: 9,
    name: 'Gupta Medical Agencies',
    phone: '9415890123',
    phone1: '',
    email: '',
    landmark: 'Aminabad Main Road',
    city: 'Lucknow',
    state: '',
    pincode: ''
  },
  {
    id: 10,
    name: 'Iyer Coir Exports',
    phone: '9847901234',
    phone1: '',
    email: '',
    landmark: 'Mattancherry, Jew Town Road',
    city: 'Kochi',
    state: '',
    pincode: ''
  },
  {
    id: 11,
    name: 'Reddy Pharma Distributors',
    phone: '9848012345',
    phone1: '',
    email: '',
    landmark: 'Sultan Bazaar, Koti',
    city: 'Hyderabad',
    state: '',
    pincode: ''
  },
  {
    id: 12,
    name: 'Singh Cold Storage',
    phone: '9815123456',
    phone1: '',
    email: '',
    landmark: 'GT Road, Focal Point',
    city: 'Ludhiana',
    state: '',
    pincode: ''
  }
];

export const MATERIALS: Material[] = ['Cotton Bales', 'Synthetic Fabric Rolls', 'Steel Pipes', 'Rice Bags', 'Wheat Flour', 'Auto Spare Parts', 'Ceramic Tiles', 'Marble Slabs', 'Electrical Cables', 'Cement Bags'].map((name, i) => ({ id: i + 1, name }));

export const GROUPS: Group[] = [
  { id: 1, name: 'Surat Textile Parties', description: 'Regular textile consignors in Surat', date: '2026-04-02' },
  { id: 2, name: 'Maharashtra Clients', description: 'Mumbai and Pune parties', date: '2026-04-18' },
  { id: 3, name: 'Monthly Billing', description: 'Customers billed monthly', date: '2026-05-05' },
  { id: 4, name: 'North India Routes', description: '', date: '2026-06-11' },
  { id: 5, name: 'Festival Offers', description: 'SMS campaign list for Diwali', date: '2026-09-30' },
  { id: 6, name: 'Agro Consignors', description: '', date: '2026-10-08' },
  { id: 7, name: 'Credit Customers', description: 'Parties with credit terms', date: '2026-10-21' },
  { id: 8, name: 'New Customers', description: '', date: '2026-11-03' },
];

export const DEPARTMENTS: Department[] = ['Operations', 'Accounts', 'Workshop', 'Booking Office', 'Administration', 'Loading & Unloading'].map((name, i) => ({ id: i + 1, name }));

export const POSITIONS: Position[] = ([
  ['Driver', 700], ['Cleaner', 450], ['Dispatch Supervisor', 650], ['Accountant', 800], ['Cashier', 600], ['Mechanic', 750],
  ['Tyre Fitter', 500], ['Booking Clerk', 550], ['Receptionist', 500], ['Manager', 1200], ['Hamal', 450], ['Godown Keeper', 550],
] as const).map(([name, perDaySalary], i) => ({ id: i + 1, name, perDaySalary }));

const TODAY = '2026-11-21';

/**
 * Registers stateful fakes for every master endpoint (members, materials, groups + memberships, departments,
 * positions, cities). Returns the live state so tests can assert what the "backend" holds.
 */
export function mockMasters() {
  const members = api.resource('/members', CUSTOMERS, (b, id) => ({ ...(b as Omit<Customer, 'id' | 'state' | 'pincode'>), id, state: '', pincode: '' }));
  const materials = api.resource('/materials', MATERIALS);
  const groups = api.resource('/groups', GROUPS, (b, id, prev) => ({ id, name: String(b.name), description: String(b.description ?? ''), date: prev?.date ?? TODAY }));
  const departments = api.resource('/departments', DEPARTMENTS);
  const positions = api.resource('/positions', POSITIONS);
  const cities = api.resource('/cities', [{ id: 1, name: 'Surat' }, { id: 2, name: 'Pune' }]);
  const memberships = new Map<number, number[]>();
  api.get(/^\/groups\/\d+\/members$/, (req) => [200, memberships.get(Number(req.url.split('/')[2])) ?? []]);
  api.post(/^\/groups\/\d+\/members$/, (req) => {
    const id = Number(req.url.split('/')[2]);
    const have = memberships.get(id) ?? [];
    const fresh = [...new Set((req.body as { customerIds: number[] }).customerIds)].filter((c) => !have.includes(c));
    memberships.set(id, [...have, ...fresh]);
    return [200, { added: fresh.length }];
  });
  return { members, materials, groups, departments, positions, cities, memberships };
}
