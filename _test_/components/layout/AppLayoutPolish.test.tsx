import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../../../src/auth/AuthContext';
import { ThemeProvider } from '../../../src/theme/ThemeContext';
import { AppLayout } from '../../../src/components/layout/AppLayout';
import { api } from '../../helpers/mockApi';

function Bomb(): never { throw new Error('boom'); }

const renderAt = (path: string, element = <div>ok</div>) => {
  api.login();
  return render(
    <ThemeProvider><AuthProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes><Route element={<AppLayout />}><Route path="*" element={element} /></Route></Routes>
      </MemoryRouter>
    </AuthProvider></ThemeProvider>,
  );
};

describe('AppLayout polish', () => {
  const swallow = (e: ErrorEvent) => e.preventDefault();
  beforeEach(() => window.addEventListener('error', swallow));
  afterEach(() => { window.removeEventListener('error', swallow); vi.restoreAllMocks(); });

  it('updates the document title from the route', () => {
    renderAt('/parcels/new');
    expect(document.title).toBe('Add Parcel | Paras Roadlines');
  });

  it('keeps the chrome and shows the fallback when a page crashes', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    renderAt('/parcels', <Bomb />);
    expect(screen.getByRole('alert')).toHaveTextContent(/something went wrong/i);
    expect(screen.getByRole('navigation', { name: /main/i })).toBeInTheDocument();
  });
});
