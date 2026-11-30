import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';
import { api } from './helpers/mockApi';

// Every test starts with an empty HTTP mock (see _test_/helpers/mockApi.ts); unmocked calls answer 404.
afterEach(() => {
  cleanup();
  api.reset();
  try {
    window.localStorage.clear();
    window.sessionStorage.clear();
  } catch {
    /* storage unavailable */
  }
  document.documentElement.removeAttribute('data-theme');
});

if (!window.matchMedia) {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }) as MediaQueryList;
}

// jsdom does not implement printing; the tripsheet print page calls it on load.
window.print = () => {};
