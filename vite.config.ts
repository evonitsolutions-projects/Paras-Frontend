/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // The backend CORS allow-list contains http://localhost:5173, so keep the dev server on that port.
  server: { port: 5173, strictPort: true },
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['_test_/**/*.test.{ts,tsx}'],
    setupFiles: ['_test_/setup.ts'],
    css: false,
  },
});
