import type { Group, GroupInput } from '../types/masters';
import { apiDelete, apiGet, apiPost } from './http';
import { crudApi, num, str, type Raw } from './crud';

const toGroup = (raw: unknown): Group => {
  const r = raw as Raw;
  return { id: num(r.id), name: str(r.name), description: str(r.description), date: str(r.date) };
};

const crud = crudApi<Group, GroupInput>('/groups', { map: toGroup });

/**
 * Table create_group plus customer membership: /api/groups.
 * The creation date is set by the backend; PUT changes only name and description (description required on update).
 */
export const groupsApi = {
  ...crud,
  /** GET /groups/:id/members -> customer ids placed in the group. */
  memberIds: async (groupId: number): Promise<number[]> => (await apiGet<unknown[]>(`/groups/${groupId}/members`)).map(num),
  /** POST /groups/:id/members { customerIds }; customers already in it are skipped. Resolves to how many were added. */
  addMembers: async (groupId: number, customerIds: number[]): Promise<number> =>
    num((await apiPost<{ added: unknown }>(`/groups/${groupId}/members`, { customerIds })).added),
  /** DELETE /groups/:id/members/:customerId */
  removeMember: (groupId: number, customerId: number): Promise<void> => apiDelete(`/groups/${groupId}/members/${customerId}`),
};
export type GroupsApi = typeof groupsApi;
