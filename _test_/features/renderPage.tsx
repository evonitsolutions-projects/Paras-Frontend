import { render } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import type { ReactElement } from 'react';
import { AuthProvider } from '../../src/auth/AuthContext';
import { ConfirmProvider } from '../../src/components/ConfirmDialog';

export function renderPage(element: ReactElement, path = '/', route = '*') {
  return renderRoutes([{ path: route, element }], path);
}

/** Render several routes at once (for flows that navigate after an action). */
export function renderRoutes(routes: { path: string; element: ReactElement }[], initial = '/') {
  return render(
    <MemoryRouter initialEntries={[initial]}>
      <AuthProvider>
        <ConfirmProvider>
          <Routes>{routes.map((r) => <Route key={r.path} path={r.path} element={r.element} />)}</Routes>
        </ConfirmProvider>
      </AuthProvider>
    </MemoryRouter>,
  );
}
