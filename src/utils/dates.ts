const pad = (n: number) => String(n).padStart(2, '0');

/** Local date as YYYY-MM-DD (never via toISOString, which shifts with the time zone). */
export const toYmd = (d: Date): string => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const todayYmd = (): string => toYmd(new Date());

/** Every date from `from` to `to` inclusive; empty when the range is inverted. */
export function eachDay(from: string, to: string): string[] {
  const out: string[] = [];
  const [y, m, d] = from.split('-').map(Number);
  for (let t = Date.UTC(y, m - 1, d); ; t += 86_400_000) {
    const day = new Date(t).toISOString().slice(0, 10);
    if (day > to) break;
    out.push(day);
  }
  return out;
}

/**
 * Parses a strict YYYY-MM-DD string to a UTC midnight timestamp.
 * Done by hand (not `new Date(str)`) so results never shift with the local time zone,
 * and impossible dates such as 2026-02-30 are rejected instead of rolling over.
 */
export function parseYmd(value: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const ts = Date.UTC(y, mo - 1, d);
  const back = new Date(ts);
  return back.getUTCFullYear() === y && back.getUTCMonth() === mo - 1 && back.getUTCDate() === d ? ts : null;
}
