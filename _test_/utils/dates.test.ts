import { eachDay, toYmd } from '../../src/utils/dates';

describe('dates', () => {
  it('formats a local date as YYYY-MM-DD', () => {
    expect(toYmd(new Date(2026, 10, 5))).toBe('2026-11-05');
  });
  it('lists every day in an inclusive range', () => {
    expect(eachDay('2026-11-29', '2026-12-02')).toEqual(['2026-11-29', '2026-11-30', '2026-12-01', '2026-12-02']);
    expect(eachDay('2026-12-02', '2026-11-29')).toEqual([]);
  });
});
