import { apiGet, type Paged } from './http';
import { num, str, type Raw } from './crud';

export type AuditAction = 'login' | 'create' | 'update' | 'delete';

export interface AuditEntry {
  id: number;
  at: string;
  actorId: number;
  actorName: string;
  action: AuditAction;
  entity: string;
  entityId: number | null;
  summary: string;
  before: unknown;
  after: unknown;
}

export interface AuditQuery { actorId?: number; action?: AuditAction | ''; from?: string; to?: string; page: number; limit: number }

const ACTIONS: AuditAction[] = ['login', 'create', 'update', 'delete'];

const toEntry = (raw: unknown): AuditEntry => {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Raw;
  const d = (r.details && typeof r.details === 'object' ? r.details : {}) as Raw;
  const action = ACTIONS.find((a) => a === r.action) ?? 'update';
  return {
    id: num(r.id), at: str(r.at), actorId: num(r.actorId), actorName: str(r.actorName), action, entity: str(r.entity),
    entityId: r.entityId === null || r.entityId === undefined ? null : num(r.entityId), summary: str(r.summary),
    before: d.before, after: d.after,
  };
};

/** The admin's change log: GET /audit (paged, newest first) and GET /audit/actors (who has an entry). */
export const auditApi = {
  list: async (q: AuditQuery): Promise<{ rows: AuditEntry[]; total: number }> => {
    const params: Record<string, string | number> = { page: q.page, limit: q.limit };
    if (q.actorId) params.actorId = q.actorId;
    if (q.action) params.action = q.action;
    if (q.from) params.from = q.from;
    if (q.to) params.to = q.to;
    const page = await apiGet<Paged<unknown>>('/audit', params);
    return { rows: page.rows.map(toEntry), total: num(page.total) };
  },
  actors: async (): Promise<{ id: number; name: string }[]> =>
    (await apiGet<Raw[]>('/audit/actors')).map((a) => ({ id: num(a.id), name: str(a.name) })),
};
