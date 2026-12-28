import { useContext, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { ChevronDown, UserRound } from 'lucide-react';
import { BrandMark } from './BrandMark';
import { AuthContext } from '../../auth/AuthContext';
import { menuFor, isGroup, type MenuGroup } from './menuConfig';

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

const isActivePath = (pathname: string, to: string) =>
  pathname === to || (to !== '/' && pathname.startsWith(to + '/'));

const groupHasActive = (g: MenuGroup, pathname: string) => g.items.some((i) => isActivePath(pathname, i.to));

export function Sidebar({ open, onClose }: SidebarProps) {
  const { pathname } = useLocation();
  const menuConfig = menuFor(useContext(AuthContext)?.user?.role);
  const [toggled, setToggled] = useState<Record<string, boolean>>({});

  const isExpanded = (g: MenuGroup) => toggled[g.label] ?? groupHasActive(g, pathname);

  return (
    <>
      {open && <div className="sidebar-backdrop" data-testid="sidebar-backdrop" onClick={onClose} />}
      <aside className={`sidebar${open ? ' sidebar--open' : ''}`}>
        <div className="sidebar__brand">
          <BrandMark className="sidebar__mark" />
          <span className="sidebar__brand-text">
            <span className="sidebar__brand-name">Paras Roadlines</span>
            <span className="sidebar__brand-sub">Transport management</span>
          </span>
        </div>
        <nav aria-label="Main">
          <ul className="sidebar__list">
            {menuConfig.map((entry) => {
              const Icon = entry.icon;
              if (!isGroup(entry)) {
                return (
                  <li key={entry.to}>
                    <NavLink to={entry.to} end className="sidebar__link" onClick={onClose}>
                      <Icon size={18} aria-hidden="true" />
                      <span>{entry.label}</span>
                    </NavLink>
                  </li>
                );
              }
              const expanded = isExpanded(entry);
              const panelId = `menu-${entry.label.replace(/\s+/g, '-').toLowerCase()}`;
              return (
                <li key={entry.label}>
                  <button
                    type="button"
                    className={`sidebar__group${groupHasActive(entry, pathname) ? ' sidebar__group--active' : ''}`}
                    aria-expanded={expanded}
                    aria-controls={panelId}
                    onClick={() => setToggled((t) => ({ ...t, [entry.label]: !expanded }))}
                  >
                    <Icon size={18} aria-hidden="true" />
                    <span>{entry.label}</span>
                    <ChevronDown size={16} aria-hidden="true" className="sidebar__chevron" />
                  </button>
                  {expanded && (
                    <ul id={panelId} className="sidebar__sub">
                      {entry.items.map((item) => (
                        <li key={item.to}>
                          <NavLink to={item.to} end className="sidebar__link sidebar__link--sub" onClick={onClose}>
                            <span>{item.label}</span>
                          </NavLink>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="sidebar__footer">
          <span className="sidebar__avatar" aria-hidden="true"><UserRound size={16} /></span>
          <span className="sidebar__role">ADMIN</span>
        </div>
      </aside>
    </>
  );
}
