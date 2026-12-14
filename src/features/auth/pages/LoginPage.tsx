import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../../auth/useAuth';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle';
import { BrandMark } from '../../../components/layout/BrandMark';
import { errorMessage } from '../../../api/http';
import './login.css';

export function LoginPage() {
  useDocumentTitle('Login');
  const { isAuthenticated, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/';
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) return <Navigate to={from} replace />;

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;
    const data = new FormData(e.currentTarget);
    setSubmitting(true);
    setError(null);
    try {
      if (await login(String(data.get('email') ?? '').trim(), String(data.get('password') ?? ''))) {
        navigate(from, { replace: true });
        return;
      }
      setError('Username/password incorrect');
    } catch (err) {
      setError(errorMessage(err, 'Could not log in. Please try again.'));
    }
    setSubmitting(false);
  };

  return (
    <main className="login">
      <div className="login__panel" aria-hidden="true">
        <div className="login__road" />
        <div className="login__brand">
          <BrandMark size={44} className="login__mark" />
          <span className="login__brand-name">Paras Roadlines</span>
          <span className="login__brand-sub">Transport management</span>
        </div>
      </div>
      <div className="login__pane">
        <div className="login__card">
          <div className="login__mobile-brand" aria-hidden="true">
            <BrandMark size={32} />
            <span>Paras Roadlines</span>
          </div>
          <h1 className="login__header">ADMIN LOG IN</h1>
          <form className="login__form" onSubmit={(e) => void onSubmit(e)}>
            {error && <div role="alert" className="login__error">{error}</div>}
            <div className="field">
              <label htmlFor="email">Username or Email</label>
              <input id="email" name="email" type="text" className="control" placeholder="abc@abc.com" autoComplete="username" autoFocus required />
            </div>
            <div className="field">
              <label htmlFor="password">Password</label>
              <input id="password" name="password" type="password" className="control" placeholder="*****" maxLength={72} autoComplete="current-password" required />
            </div>
            <button type="submit" name="login" className="btn btn--primary btn--block btn--lg" disabled={submitting} aria-busy={submitting || undefined}>Login</button>
          </form>
        </div>
      </div>
    </main>
  );
}
