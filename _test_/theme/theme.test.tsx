import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThemeProvider } from '../../src/theme/ThemeContext';
import { useTheme } from '../../src/theme/useTheme';

function Probe() {
  const { theme, resolvedTheme, toggleTheme, setTheme } = useTheme();
  return (
    <div>
      <span data-testid="theme">{theme}</span>
      <span data-testid="resolved">{resolvedTheme}</span>
      <button onClick={toggleTheme}>toggle</button>
      <button onClick={() => setTheme('system')}>system</button>
    </div>
  );
}

const mockMatchMedia = (dark: boolean) => {
  window.matchMedia = ((query: string) => ({
    matches: dark && query.includes('dark'),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia;
};

const renderProbe = () =>
  render(
    <ThemeProvider>
      <Probe />
    </ThemeProvider>,
  );

describe('theme', () => {
  afterEach(() => vi.restoreAllMocks());

  it('defaults to system and resolves light when OS is light', () => {
    mockMatchMedia(false);
    renderProbe();
    expect(screen.getByTestId('theme')).toHaveTextContent('system');
    expect(screen.getByTestId('resolved')).toHaveTextContent('light');
    expect(document.documentElement).toHaveAttribute('data-theme', 'light');
  });

  it('resolves dark when OS prefers dark', () => {
    mockMatchMedia(true);
    renderProbe();
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
  });

  it('toggles between light and dark and sets data-theme', async () => {
    mockMatchMedia(false);
    renderProbe();
    await userEvent.click(screen.getByText('toggle'));
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
    await userEvent.click(screen.getByText('toggle'));
    expect(document.documentElement).toHaveAttribute('data-theme', 'light');
  });

  it('persists choice to localStorage', async () => {
    mockMatchMedia(false);
    renderProbe();
    await userEvent.click(screen.getByText('toggle'));
    expect(localStorage.getItem('theme')).toBe('dark');
  });

  it('restores persisted choice', () => {
    mockMatchMedia(false);
    localStorage.setItem('theme', 'dark');
    renderProbe();
    expect(screen.getByTestId('theme')).toHaveTextContent('dark');
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
  });

  it('survives localStorage throwing', async () => {
    mockMatchMedia(false);
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    renderProbe();
    expect(document.documentElement).toHaveAttribute('data-theme', 'light');
    await userEvent.click(screen.getByText('toggle'));
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
  });

  it('throws when useTheme is used outside provider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const mute = (e: Event) => e.preventDefault();
    window.addEventListener('error', mute);
    expect(() => render(<Probe />)).toThrow(/ThemeProvider/);
    window.removeEventListener('error', mute);
  });
});
