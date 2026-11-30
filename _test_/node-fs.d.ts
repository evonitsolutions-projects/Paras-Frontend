// Minimal typing for the one Node API the tests use (the project ships no @types/node).
// Vitest stubs `?raw` CSS imports to '' (css: false), so stylesheet assertions read the file directly.
declare module 'node:fs' {
  export function readFileSync(path: string, encoding: 'utf8'): string;
}
