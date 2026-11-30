import { parseYmd } from '../../src/utils/dates';

describe('parseYmd', () => {
  it('parses a valid date to a UTC timestamp', () => {
    expect(parseYmd('2026-11-21')).toBe(Date.UTC(2026, 10, 21));
  });
  it('rejects malformed or impossible dates', () => {
    expect(parseYmd('2026-02-30')).toBeNull();
    expect(parseYmd('21-11-2026')).toBeNull();
    expect(parseYmd('')).toBeNull();
  });
});
