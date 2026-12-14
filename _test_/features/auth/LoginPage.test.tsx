import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../../../src/auth/AuthContext';
import { LoginPage } from '../../../src/features/auth/pages/LoginPage';
import { api } from '../../helpers/mockApi';

const USER = { id: 1, email: 'admin@example.test', username: 'admin@example.test' };

const renderLogin = () =>
  render(
    <AuthProvider>
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<div>home</div>} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  );

const submit = async (email: string, password: string) => {
  if (email) await userEvent.type(screen.getByLabelText('Username or Email'), email);
  if (password) await userEvent.type(screen.getByLabelText('Password'), password);
  await userEvent.click(screen.getByRole('button', { name: 'Login' }));
};

beforeEach(() => api.fail('get', '/auth/me', 401, 'Authentication required'));

describe('LoginPage (index.php)', () => {
  it('sets the document title', () => {
    renderLogin();
    expect(document.title).toBe('Login | Paras Roadlines');
  });

  it('shows the ADMIN LOG IN card with the legacy fields', () => {
    renderLogin();
    expect(screen.getByRole('heading', { level: 1, name: 'ADMIN LOG IN' })).toBeInTheDocument();
    const email = screen.getByLabelText('Username or Email');
    expect(email).toHaveAttribute('type', 'text');
    expect(email).toHaveAttribute('placeholder', 'abc@abc.com');
    expect(email).toBeRequired();
    const password = screen.getByLabelText('Password');
    expect(password).toHaveAttribute('type', 'password');
    expect(password).toHaveAttribute('placeholder', '*****');
    expect(password).toHaveAttribute('maxlength', '72');
    expect(password).toBeRequired();
    expect(screen.queryByRole('button', { name: /show password/i })).toBeNull();
  });

  it('logs in against POST /auth/login and navigates home', async () => {
    api.post('/auth/login', { user: USER });
    renderLogin();
    await submit('admin@example.test', 'test-password');
    expect(await screen.findByText('home')).toBeInTheDocument();
    expect(api.last('post', '/auth/login')?.body).toEqual({ email: 'admin@example.test', password: 'test-password' });
  });

  it('shows the legacy error text for invalid credentials (401)', async () => {
    api.fail('post', '/auth/login', 401, 'Invalid email or password', undefined, 'INVALID_CREDENTIALS');
    renderLogin();
    await submit('admin@example.test', 'wrong');
    expect(await screen.findByRole('alert')).toHaveTextContent('Username/password incorrect');
    expect(screen.queryByText('home')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Login' })).toBeEnabled();
  });

  it('refuses a driver or trip assigner login', async () => {
    api.post('/auth/login', { user: { ...USER, role: 'driver' } });
    api.post('/auth/logout', {});
    renderLogin();
    await submit('ravi', 'drive-pass-1');
    expect(await screen.findByRole('alert')).toHaveTextContent('cannot use the admin website');
    expect(screen.queryByText('home')).not.toBeInTheDocument();
  });

  it('shows the server message for other failures', async () => {
    api.networkError('/auth/login', 'post');
    renderLogin();
    await submit('admin@example.test', 'test-password');
    expect(await screen.findByRole('alert')).toHaveTextContent(/could not reach the server/i);
  });

  it('disables Login while the request is in flight (no double submit)', async () => {
    api.pending('/auth/login', 'post');
    renderLogin();
    await submit('admin@example.test', 'test-password');
    expect(screen.getByRole('button', { name: 'Login' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Login' }));
    expect(api.calls('post', '/auth/login')).toHaveLength(1);
  });

  it('does not submit with empty fields', async () => {
    renderLogin();
    await submit('', '');
    expect(screen.queryByText('home')).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(api.calls('post')).toHaveLength(0);
  });

  it('redirects to home if already logged in', async () => {
    api.login(USER);
    renderLogin();
    expect(await screen.findByText('home')).toBeInTheDocument();
  });
});
