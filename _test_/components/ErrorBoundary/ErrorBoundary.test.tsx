import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { ErrorBoundary } from '../../../src/components/ErrorBoundary';

function Boom({ explode }: { explode: boolean }) {
  if (explode) throw new Error('kaboom');
  return <p>fine</p>;
}

describe('ErrorBoundary', () => {
  const swallow = (e: ErrorEvent) => e.preventDefault();
  beforeEach(() => { vi.spyOn(console, 'error').mockImplementation(() => {}); window.addEventListener('error', swallow); });
  afterEach(() => { window.removeEventListener('error', swallow); vi.restoreAllMocks(); });

  it('renders children when nothing throws', () => {
    render(<ErrorBoundary><Boom explode={false} /></ErrorBoundary>);
    expect(screen.getByText('fine')).toBeInTheDocument();
  });

  it('shows a friendly fallback with an alert role and no raw error text', () => {
    render(<ErrorBoundary><Boom explode /></ErrorBoundary>);
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /something went wrong/i })).toBeInTheDocument();
    expect(screen.queryByText(/kaboom/)).toBeNull();
  });

  it('reload button calls the injected reload handler', async () => {
    const onReload = vi.fn();
    render(<ErrorBoundary onReload={onReload}><Boom explode /></ErrorBoundary>);
    await userEvent.click(screen.getByRole('button', { name: /reload/i }));
    expect(onReload).toHaveBeenCalled();
  });

  it('resets when resetKey changes (e.g. navigating away)', () => {
    const ui = (key: string, explode: boolean) => (
      <MemoryRouter><ErrorBoundary resetKey={key}><Boom explode={explode} /></ErrorBoundary></MemoryRouter>
    );
    const { rerender } = render(ui('a', true));
    expect(screen.getByRole('alert')).toBeInTheDocument();
    rerender(ui('b', false));
    expect(screen.getByText('fine')).toBeInTheDocument();
  });
});
