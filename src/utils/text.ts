/** Case- and whitespace-insensitive equality (the legacy duplicate-name rule). */
export const sameText = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
