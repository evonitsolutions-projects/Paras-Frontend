import { render, screen, within } from '@testing-library/react';
import { ParcelPrintPage } from '../../../src/features/parcels/pages/ParcelPrintPage';
import { ParcelReceipt } from '../../../src/features/parcels/components/ParcelReceipt';
import { packageCount, splitSlots } from '../../../src/utils/parcelSlots';
import { renderPage } from '../renderPage';
import { api } from '../../helpers/mockApi';
import { parcel } from '../../fixtures/parcels';

const P = parcel({ id: 7, invoice: 'INV-5', consignorPhone: '9811789012', consigneePhone: '9898123456', fromCity: 'Belgaum', toCity: 'Pune', material: 'Steel Pipes,Rice Bags,Cement Bags', noOfPackage: '3,4,1', freight: 400, hamali: 20, crossAmount: 30, otherCharges: 5, total: 465 });

const open = (id: number) => renderPage(<ParcelPrintPage />, `/parcels/${id}/print`, '/parcels/:id/print');
const copies = () => screen.findAllByRole('article', { name: 'Lorry receipt' });

beforeEach(() => { api.get('/parcels/7', P); });

describe('ParcelPrintPage (p1.php)', () => {
  it('loads the parcel from GET /parcels/:id and renders the receipt three times with dashed separators', async () => {
    const p = P;
    open(7);
    const all = await copies();
    expect(api.calls('get', '/parcels/7')).toHaveLength(1);
    expect(all).toHaveLength(3);
    for (const c of all) {
      const r = within(c);
      expect(r.getByRole('heading', { name: 'PARAS ROADLINES' })).toBeInTheDocument();
      expect(r.getByText('GSTIN: 29DLJPP1094Q1Z4')).toBeInTheDocument();
      expect(r.getByText('Shop NO.9/10, Karanjimath Complex,Raviwar Peth,Belgavi')).toBeInTheDocument();
      expect(r.getByText('Mobile Number :- 9148598355, 9945390155')).toBeInTheDocument();
      expect(r.getByText(`Consignor: ${p.consignorName}`)).toBeInTheDocument();
      expect(r.getByText(`Consignee: ${p.consigneeName}`)).toBeInTheDocument();
      expect(r.getByText(`From: ${p.fromCity}`)).toBeInTheDocument();
      expect(r.getByText(`To: ${p.toCity}`)).toBeInTheDocument();
      expect(r.getByText(`Date: ${p.date}, PH: ${p.consigneePhone}`)).toBeInTheDocument();
    }
    expect(screen.getAllByText('--x--x--')).toHaveLength(2);
  });

  it('formats the LR number as 24/<id> with the invoice and phone', async () => {
    open(7);
    const first = (await copies())[0]!;
    expect(within(first).getByText('LR No: 24/7, Invoice: INV-5, PH: 9811789012')).toBeInTheDocument();
  });

  it('omits the invoice part when there is no invoice', async () => {
    api.get('/parcels/8', { ...P, id: 8, invoice: '' });
    open(8);
    const first = (await copies())[0]!;
    expect(within(first).getByText('LR No: 24/8, PH: 9811789012')).toBeInTheDocument();
  });

  it('prints the goods table with materials, package slots, their sum and the fixed rows', async () => {
    const p = P;
    open(7);
    const first = within((await copies())[0]!);
    expect(first.getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['Daily Service', 'Material', 'No Pkgs', 'Rate', 'Rs.']);
    expect(first.getByText(/^H\.Bagewadi, M\.K\.Hubli, Itagi cross,/)).toBeInTheDocument();
    for (const m of splitSlots(p.material).filter(Boolean)) expect(first.getAllByText(m, { exact: false }).length).toBeGreaterThan(0);
    expect(first.getByTestId('pkg-total')).toHaveTextContent(String(packageCount(p.noOfPackage)));
    expect(first.getByTestId('pkg-total')).toHaveTextContent('8');
    const row = (label: string) => first.getByText(label).closest('td')!.nextElementSibling as HTMLElement;
    expect(row('freight charges:')).toHaveTextContent('400');
    expect(row('Hamali:')).toHaveTextContent('20');
    expect(row('Service tax:')).toHaveTextContent('10');
    expect(row('cross Amount')).toHaveTextContent('30');
    expect(row('other charges:')).toHaveTextContent('5');
    expect(row('Total Amount:')).toHaveTextContent('465');
    expect(row('Status Of Amount')).toHaveTextContent('To Pay');
  });

  it('shows Paid for status 2', async () => {
    api.get('/parcels/8', { ...P, id: 8, statusOfAmount: 2 });
    open(8);
    expect(within((await copies())[0]!).getByText('Status Of Amount').closest('td')!.nextElementSibling).toHaveTextContent('Paid');
  });

  it('the receipt shows Due for a status that is neither To Pay nor Paid', () => {
    render(<ParcelReceipt parcel={{ ...P, statusOfAmount: 3 as never }} />);
    const first = within(screen.getAllByRole('article', { name: 'Lorry receipt' })[0]!);
    expect(first.getByText('Status Of Amount').closest('td')!.nextElementSibling).toHaveTextContent('Due');
  });

  it('carries the terms, note, signature and a QR code per copy', async () => {
    open(7);
    const all = await copies();
    for (const c of all) {
      const r = within(c);
      expect(r.getByText(/^T&C: 1\)All Consignment are carried entirely at owner's risk\./)).toHaveTextContent('(For PARAS ROADLINES)');
      expect(r.getByText('*Note: Any Querries should Be Resolved With In Three Working Days')).toBeInTheDocument();
      expect(r.getByText('Consignee Signature:...........')).toBeInTheDocument();
      const qr = r.getByRole('img', { name: 'QR code' });
      expect(qr.querySelector('path')).not.toBeNull();
    }
  });

  it('has a print button and no extra navigation', async () => {
    open(7);
    await copies();
    expect(screen.getByRole('button', { name: /print/i })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /back to parcels/i })).toBeNull();
  });

  it('shows a loading state, then not found for an unknown parcel', async () => {
    api.fail('get', '/parcels/99999', 404, 'Parcel not found');
    open(99999);
    expect(screen.getByRole('status', { name: 'Loading parcel' })).toBeInTheDocument();
    expect(await screen.findByText(/parcel not found/i)).toBeInTheDocument();
  });

  it('shows the backend message when the parcel cannot be loaded', async () => {
    api.fail('get', '/parcels/5', 500, 'Database unavailable');
    open(5);
    expect(await screen.findByText('Database unavailable')).toBeInTheDocument();
  });
});
