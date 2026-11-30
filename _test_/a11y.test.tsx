import { render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { AuthProvider } from '../src/auth/AuthContext';
import { ThemeProvider } from '../src/theme/ThemeContext';
import { ConfirmProvider } from '../src/components/ConfirmDialog';
import { appRoutes } from '../src/routes';
import { api } from './helpers/mockApi';
import { mockMasters } from './fixtures/masters';

const PATHS = [
  '/', '/parcels', '/parcels/new', '/vehicles', '/vehicles/new', '/vehicles/expiry', '/tripsheets', '/tripsheets/new', '/tripsheets/print', '/tripsheets/vehicle/1',
  '/employees', '/employees/new', '/employees/1/edit', '/attendance', '/attendance/new', '/attendance/1', '/positions', '/salary/new', '/salary/advance', '/salary/advance/new',
  '/salary/details', '/members', '/members/1/edit', '/materials', '/groups', '/groups/1/edit', '/groups/members', '/departments', '/departments/1/edit', '/positions/1/edit', '/sms/send', '/sms/sent', '/sms/sent/all', '/sms/sent/individual', '/reports/daybook',
  '/reports/daybook/view', '/reports/tripsheets', '/reports/tripsheets/1', '/reports/individual', '/reports/destination', '/reports/destination-new', '/reports/cross', '/nope',
];

const hasName = (el: Element): boolean => {
  const e = el as HTMLInputElement;
  if (el.getAttribute('aria-label')?.trim() || el.getAttribute('aria-labelledby') || el.getAttribute('title')) return true;
  if (e.labels && e.labels.length > 0) return true;
  if (el.tagName === 'BUTTON' || el.tagName === 'A') return (el.textContent ?? '').trim().length > 0;
  return false;
};

// Backend answers for the pages already on the API (dashboard, masters).
beforeEach(() => { api.get('/dashboard', { parcels: 1, staff: 2, vehicles: 3, customers: 4 }); mockMasters(); });

describe('a11y audit across routes', () => {
  it.each(PATHS)('%s: controls are named and headings do not skip levels', async (path) => {
    api.login();
    const router = createMemoryRouter(appRoutes, { initialEntries: [path] });
    const { container } = render(
      <ThemeProvider><AuthProvider><ConfirmProvider><RouterProvider router={router} /></ConfirmProvider></AuthProvider></ThemeProvider>,
    );
    await waitFor(() => expect(screen.getAllByRole('heading', { level: 1 }).length).toBeGreaterThan(0));
    await new Promise((r) => setTimeout(r, 30));

    const unnamed = [...container.querySelectorAll('input:not([type=hidden]), select, textarea, button, a[href]')].filter((el) => !hasName(el));
    expect(unnamed.map((el) => el.outerHTML.slice(0, 120))).toEqual([]);

    const levels = [...container.querySelectorAll('h1,h2,h3,h4,h5,h6')].map((h) => Number(h.tagName[1]));
    expect(levels.filter((l) => l === 1)).toHaveLength(1);
    levels.forEach((l, i) => { if (i > 0) expect(l - levels[i - 1]).toBeLessThanOrEqual(1); });
  });
});
