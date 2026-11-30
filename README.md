# Paras Roadlines - Frontend

Admin UI for a transport/parcel business: parcels, tripsheets, vehicles, employees, attendance, salary, SMS and reports.
React 18 + TypeScript (strict), Vite, React Router v6, react-hook-form + zod, @tanstack/react-table, react-to-print, react-hot-toast, lucide-react.

The app talks to the Node/Express backend in `../backend` (default `http://localhost:4000/api`). Every module uses the API;
there is no static or in-memory data in `src`.

## Setup

```bash
# 1. start the backend (API on http://localhost:4000, MySQL via docker compose) - see ../backend
# 2. frontend:
npm install
cp .env.example .env   # only variable: VITE_API_URL=http://localhost:4000/api
npm run dev            # http://localhost:5173 (the backend's CORS allows this origin)
```

Log in with an admin account that exists in the backend database (`admin` table).

Sign in with an admin row of the backend (`POST /auth/login`); the session is the backend's httpOnly `prl_token` cookie.
On start the app calls `GET /auth/me` (spinner, no flash of the login page); any later 401 logs the user out with
"Your session has expired. Please log in again." and ProtectedRoute redirects to /login (returning afterwards).

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Vite dev server |
| `npm run build` | Type-check then production build into `dist/` |
| `npm test` | Vitest in watch mode (`npm test -- --run` for a single run) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint |

## Structure

```
src/
  api/          http.ts (axios client) + one module per backend resource (mappers to the frontend types)
  auth/         AuthContext, ProtectedRoute
  theme/        ThemeContext (light/dark/system, persisted in localStorage)
  components/   Shared UI: DataTable, FormField, Card, PageHeader, EmptyState, Spinner, ErrorBoundary, layout/ ...
  features/<module>/{pages,components}   One folder per module (dashboard, parcels, vehicles, ...)
  hooks/        useDocumentTitle
  utils/        Pure logic (calcParcelTotal, calcSalary, dates, dashboard aggregator, reports/ ...)
  types/        Domain types
  styles/       tokens.css (design tokens, light + dark) and base.css
```

Pages only call `src/api`; `src/api/*` only calls the backend through `src/api/http.ts`.

## Backend integration

- `src/api/http.ts`: the single axios instance (`baseURL` = `VITE_API_URL`, `withCredentials`), typed helpers
  `apiGet/apiPost/apiPut/apiDelete`, `Paged<T>`. Every failure rejects with `ApiError { status, code, message, details, fieldErrors }`
  (422 messages read `field: message`; no response = "Could not reach the server..."). `errorMessage(err, fallback)` for toasts:
  `notify.error(errorMessage(e, 'Could not save'))`. `onUnauthorized(cb)` fires on 401 outside /auth/*.
- `src/api/crud.ts`: `crudApi<T, I>(base, { map, getVia })` for simple REST resources + `num`/`str` mappers (backend
  money columns are varchar in MySQL; map to numbers in the api layer, never in pages).
- `src/components/DataTable`: `server` prop + `useServerTable(fetchPage, { pageSize, sort, debounceMs }, deps)` for backend
  paging/sort/search (debounced, stale responses ignored, back to page 1 on search/sort/size/deps change).
- `src/hooks/useAsync.ts`: `{ data, error, loading, reload }` for one-off loads.
- Tests: `_test_/helpers/mockApi.ts` (axios-mock-adapter on the same instance, reset after each test by `_test_/setup.ts`):
  `api.get/post/put/delete(url, body|fn, status)`, `api.fail(method, url, status, message, details)`, `api.pending`,
  `api.networkError`, `api.resource(base, rows)` (stateful CRUD fake), `api.login()`, `api.calls()/api.last()`.
  Newest registration wins. Test data lives in `_test_/fixtures/` (e.g. `mockMasters()`), never in src. Styling is custom CSS driven by the tokens in `src/styles/tokens.css`; hard-coded colours are
allowed only in tokens.css and the print/receipt styles (parcel receipt, tripsheet sheet, salary slip, print area).

## Tests

All tests live in `_test_/` and mirror `src/` (e.g. `src/utils/calc.ts` -> `_test_/utils/calc.test.ts`).
Vitest + React Testing Library + jest-dom + user-event; setup in `_test_/setup.ts`. `_test_/a11y.test.tsx` audits every
route for unnamed controls and skipped heading levels. `_test_/helpers/mockApi.ts` is the HTTP mock (see Backend integration); `_test_/fixtures/` holds test data. `useServerTable` has a StrictMode test (`_test_/components/DataTable/useServerTable.strict.test.tsx`). `_test_/features/renderPage.tsx` is the shared page render helper.

## Open items

Decisions that could not be confirmed from the legacy PHP app are marked `// OPEN:` in the code (`grep -rn "OPEN:" src`):

- `src/utils/calcParcelTotal.ts` - legacy total adds txt5/txt6 (unknown meaning) and a hard-coded 10; we use freight + hamali + other + fixed 10.
- `src/utils/calcSalary.ts` - the PHP deducted absent days twice; we apply a single penalty. Also unknown behaviour when advances exceed earnings (we pay 0 and report the shortfall).
- `src/utils/reports/destination.ts`, `src/features/reports/pages/DestinationReportPage.tsx` - the PHP app has two destination report variants; one is implemented.
- `src/api/sms.ts` - no SMS gateway/provider chosen; the default sender sends nothing.
