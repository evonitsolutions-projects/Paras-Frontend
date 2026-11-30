import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider, SESSION_EXPIRED_MESSAGE } from '../../src/auth/AuthContext';
import { useAuth } from '../../src/auth/useAuth';
import { ProtectedRoute } from '../../src/auth/ProtectedRoute';
import { apiGet } from '../../src/api/http';
import { notify } from '../../src/utils/notify';
import { api } from '../helpers/mockApi';

vi.mock('../../src/utils/notify', () => ({ notify: { success: vi.fn(), error: vi.fn() } }));
beforeEach(() => vi.clearAllMocks());

const USER = { id: 1, email: 'admin@example.test', username: 'admin@example.test' };

function Probe() {
  const { status, user, login, logout } = useAuth();
  return (
    <div>
      <span data-testid="state">{status === 'authenticated' ? `in:${user?.username}` : status}</span>
      <button onClick={() => void login('admin@example.test', 'test-password').then((ok) => { document.title = `login:${ok}`; })}>good</button>
      <button onClick={() => void login('admin@example.test', 'nope').then((ok) => { document.title = `login:${ok}`; })}>bad</button>
      <button onClick={() => void logout()}>logout</button>
    </div>
  );
}

const renderProbe = () => render(<AuthProvider><Probe /></AuthProvider>);

describe('AuthContext (backend session)', () => {
  it('is loading until GET /auth/me answers, then anonymous on 401', async () => {
    api.fail('get', '/auth/me', 401, 'Authentication required');
    renderProbe();
    expect(screen.getByTestId('state')).toHaveTextContent('loading');
    expect(await screen.findByText('anonymous')).toBeInTheDocument();
  });

  it('restores the session from GET /auth/me', async () => {
    api.login(USER);
    renderProbe();
    expect(await screen.findByText('in:admin@example.test')).toBeInTheDocument();
    expect(api.calls('get', '/auth/me')).toHaveLength(1);
  });

  it('logs in with POST /auth/login { email, password }', async () => {
    api.post('/auth/login', { user: USER });
    renderProbe();
    await screen.findByText('anonymous');
    await userEvent.click(screen.getByText('good'));
    expect(await screen.findByText('in:admin@example.test')).toBeInTheDocument();
    expect(api.last('post', '/auth/login')?.body).toEqual({ email: 'admin@example.test', password: 'test-password' });
    expect(document.title).toBe('login:true');
    expect(sessionStorage.length).toBe(0);
  });

  it('resolves false on 401 invalid credentials and stays logged out', async () => {
    api.fail('post', '/auth/login', 401, 'Invalid email or password', undefined, 'INVALID_CREDENTIALS');
    renderProbe();
    await screen.findByText('anonymous');
    await userEvent.click(screen.getByText('bad'));
    await vi.waitFor(() => expect(document.title).toBe('login:false'));
    expect(screen.getByTestId('state')).toHaveTextContent('anonymous');
  });

  it('logs out with POST /auth/logout', async () => {
    api.login(USER);
    renderProbe();
    await screen.findByText('in:admin@example.test');
    await userEvent.click(screen.getByText('logout'));
    expect(await screen.findByText('anonymous')).toBeInTheDocument();
    expect(api.calls('post', '/auth/logout')).toHaveLength(1);
  });

  it('clears the user and tells them the session expired when a data call returns 401', async () => {
    api.login(USER);
    renderProbe();
    await screen.findByText('in:admin@example.test');
    api.fail('get', '/members', 401, 'Authentication required');
    await act(async () => { await apiGet('/members').catch(() => {}); });
    expect(screen.getByTestId('state')).toHaveTextContent('anonymous');
    expect(notify.error).toHaveBeenCalledWith(SESSION_EXPIRED_MESSAGE);
  });

  it('throws outside provider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const mute = (e: Event) => e.preventDefault();
    window.addEventListener('error', mute);
    expect(() => render(<Probe />)).toThrow(/AuthProvider/);
    window.removeEventListener('error', mute);
    vi.restoreAllMocks();
  });
});

describe('ProtectedRoute', () => {
  function LoginProbe() {
    const loc = useLocation();
    return <div>login page from {(loc.state as { from?: string } | null)?.from}</div>;
  }
  const renderAt = (path = '/secret?x=1') =>
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route path="/login" element={<LoginProbe />} />
            <Route element={<ProtectedRoute />}>
              <Route path="/secret" element={<div>secret</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AuthProvider>,
    );

  it('shows a loading state (not the login page) while the session is checked', () => {
    api.pending('/auth/me');
    renderAt();
    expect(screen.getByRole('status', { name: 'Checking session' })).toBeInTheDocument();
    expect(screen.queryByText(/login page/)).toBeNull();
  });

  it('redirects to /login with the original location when logged out', async () => {
    api.fail('get', '/auth/me', 401, 'Authentication required');
    renderAt();
    expect(await screen.findByText('login page from /secret?x=1')).toBeInTheDocument();
  });

  it('renders child when logged in', async () => {
    api.login();
    renderAt();
    expect(await screen.findByText('secret')).toBeInTheDocument();
  });

  it('redirects to /login when the session expires', async () => {
    api.login();
    renderAt();
    await screen.findByText('secret');
    api.fail('get', '/members', 401, 'Authentication required');
    await act(async () => { await apiGet('/members').catch(() => {}); });
    expect(await screen.findByText(/login page/)).toBeInTheDocument();
  });
});
