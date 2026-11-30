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
