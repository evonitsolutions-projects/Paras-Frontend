import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Navbar } from './Navbar';
import { Sidebar } from './Sidebar';
import { ErrorBoundary } from '../ErrorBoundary';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { routeTitle } from '../../utils/routeTitles';
import './layout.css';

export function AppLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const { pathname } = useLocation();

  useDocumentTitle(routeTitle(pathname));
  useEffect(() => setDrawerOpen(false), [pathname]);

  return (
    <div className={`app${collapsed ? ' app--collapsed' : ''}`}>
      <Sidebar open={drawerOpen} onClose={() => setDrawerOpen(false)} />
      <div className="app__main">
        <Navbar onMenuClick={() => { setDrawerOpen((o) => !o); setCollapsed((c) => !c); }} />
        <main className="app__content" id="main-content">
          <ErrorBoundary resetKey={pathname}>
            <Outlet />
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
}
