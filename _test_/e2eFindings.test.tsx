import indexHtml from '../index.html?raw';
import { readFileSync } from 'node:fs';
import { render, screen } from '@testing-library/react';
import { App } from '../src/App';
import { api } from './helpers/mockApi';

/** All `@media print { ... }` bodies of a stylesheet, concatenated (brace-balanced). */
function printBlocks(css: string): string {
  let out = '';
  let i = css.indexOf('@media print');
  while (i !== -1) {
    let j = css.indexOf('{', i) + 1;
    let depth = 1;
    const start = j;
    while (depth > 0 && j < css.length) {
      if (css[j] === '{') depth++;
      else if (css[j] === '}') depth--;
      j++;
    }
    out += css.slice(start, j - 1) + '\n';
    i = css.indexOf('@media print', j);
  }
  return out.replace(/\s+/g, ' ');
}

describe('E2E findings', () => {
  it('index.html declares a favicon, so browsers do not request a missing /favicon.ico (404 on every load)', () => {
    expect(indexHtml).toMatch(/<link[^>]+rel="icon"[^>]+href="data:image\/svg\+xml/);
  });

  describe('print stylesheet keeps wide report tables inside an A4 page', () => {
    const print = printBlocks(readFileSync('src/styles/base.css', 'utf8') /* vitest runs from frontend/ */);

    it('lets table headers (incl. numeric ones) wrap when printed', () => {
      expect(print).toMatch(/\.table th, \.table th\.num[^{]*\{[^}]*white-space: normal/);
    });
    it('uses a compact table font when printed', () => {
      expect(print).toMatch(/\.table \{[^}]*font-size: 10px/);
    });
    it('drops the wide screen padding on first/last cells when printed', () => {
      expect(print).toMatch(/\.table th:first-child, \.table td:first-child[^{]*\{[^}]*padding-left: 4px/);
      expect(print).toMatch(/\.table th:last-child, \.table td:last-child[^{]*\{[^}]*padding-right: 4px/);
    });
  });

  describe('parcel receipt prints all 3 copies on ONE A4 portrait page (p1.php)', () => {
    const css = readFileSync('src/features/parcels/components/parcels.css', 'utf8');
    const print = printBlocks(css);

    it('uses its own named A4 portrait page with a small margin (not the shared 12mm @page of other print sheets)', () => {
      const flat = css.replace(/\s+/g, ' ');
      expect(flat).toMatch(/@page parcel-receipt \{[^}]*size: A4 portrait/);
      expect(flat).toMatch(/@page parcel-receipt \{[^}]*margin: [0-6]mm/);
      expect(print).toMatch(/\.parcel-receipts \{[^}]*page: parcel-receipt/);
    });
    it('never splits a copy across pages', () => {
      expect(print).toMatch(/\.parcel-receipt \{[^}]*page-break-inside: avoid/);
      expect(print).toMatch(/\.parcel-receipt \{[^}]*break-inside: avoid/);
    });
    it('is compact enough for 3 copies per sheet: small type, tight cells, smaller QR code, no screen width cap', () => {
      // Measured in Chrome (print to PDF, A4): at 11px all 3 copies stay on ONE page even with 3 materials, long names and an invoice.
      expect(print).toMatch(/\.parcel-receipt \{[^}]*font-size: (9|9\.5|10|10\.5|11)px/);
      expect(print).toMatch(/\.parcel-receipt th, \.parcel-receipt td \{[^}]*padding: [01](px)? \d/);
      expect(print).toMatch(/\.parcel-receipt__qr \{[^}]*width: [3-5]\dpx/);
      expect(print).toMatch(/\.parcel-receipts \{[^}]*max-width: none/);
    });
    it('stays black on white', () => {
      expect(print).toMatch(/\.parcel-receipt \{[^}]*color: #000/);
      expect(print).toMatch(/\.parcel-receipt \{[^}]*background: #fff/);
    });
  });

  it('opts into the React Router v7 future flags, so no "Future Flag Warning" is logged on every page load', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    api.fail('get', '/auth/me', 401, 'Unauthorized');
    window.history.pushState({}, '', '/login');
    render(<App />);
    expect(await screen.findByRole('button', { name: 'Login' })).toBeInTheDocument();
    const flagWarnings = warn.mock.calls.filter((c) => String(c[0]).includes('Future Flag'));
    warn.mockRestore();
    expect(flagWarnings).toEqual([]);
  });
});
