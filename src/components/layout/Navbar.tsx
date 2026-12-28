import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronDown, Maximize, Menu, Moon, PowerOff, Sun, User } from 'lucide-react';
import { useTheme } from '../../theme/useTheme';
import { useAuth } from '../../auth/useAuth';

export function Navbar({ onMenuClick }: { onMenuClick: () => void }) {
  const { resolvedTheme, toggleTheme } = useTheme();
  const { logout, user } = useAuth();
  // Who is signed in: the role (Admin / Manager) and the login name, so each portal shows its own user.
  const roleLabel = user?.role === 'manager' ? 'Manager' : 'Admin';
  const who = user?.username || user?.email || '';
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setMenuOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  const nextTheme = resolvedTheme === 'dark' ? 'light' : 'dark';

  const onLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen?.();
    else void document.documentElement.requestFullscreen?.();
  };

  return (
    <header className="navbar no-print">
      <button type="button" className="btn btn--ghost btn--icon navbar__icon" aria-label="Open menu" onClick={onMenuClick}>
        <Menu size={18} aria-hidden="true" />
      </button>
      <Link to="/" className="navbar__title">Transport Management System</Link>
      <div className="navbar__spacer" />
      <div className="navbar__actions">
        <button
          type="button"
          className="btn btn--ghost btn--icon navbar__icon"
          aria-label={`Switch to ${nextTheme} theme`}
          onClick={toggleTheme}
        >
          {resolvedTheme === 'dark' ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
        </button>
        <button type="button" className="btn btn--ghost btn--icon navbar__icon" aria-label="Toggle fullscreen" onClick={toggleFullscreen}>
          <Maximize size={17} aria-hidden="true" />
        </button>
        <span className="navbar__divider" aria-hidden="true" />
        <div className="navbar__user" ref={ref}>
          <button
            type="button"
            className="btn btn--ghost navbar__user-btn"
            aria-label="User menu"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((o) => !o)}
          >
            <span className="navbar__avatar" aria-hidden="true"><User size={16} /></span>
            <span className="navbar__who">
              <span className="navbar__role" data-role={roleLabel.toLowerCase()}>{roleLabel}</span>
              {who ? <span className="navbar__name">{who}</span> : null}
            </span>
            <ChevronDown size={14} aria-hidden="true" className="navbar__caret" />
          </button>
          {menuOpen && (
            <div role="menu" className="navbar__dropdown">
              <div className="navbar__account" aria-label={`Signed in as ${roleLabel}`}>
                <strong>{roleLabel}</strong>
                {who ? <span>{who}</span> : null}
              </div>
              <button type="button" role="menuitem" className="navbar__item" onClick={() => void onLogout()}>
                <PowerOff size={16} aria-hidden="true" />Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
