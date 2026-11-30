import type { Position, PositionInput } from '../types/masters';
import { crudApi, num, str, type Raw } from './crud';

export const toPosition = (raw: unknown): Position => {
  const r = raw as Raw;
  return { id: num(r.id), name: str(r.name), perDaySalary: num(r.perDaySalary) };
};

/** Table position: /api/positions (no GET /:id route, so get() reads the list). Delete is 409 while employees use it. */
export const positionsApi = crudApi<Position, PositionInput>('/positions', { map: toPosition, getVia: 'list', entity: 'Position' });
