import { groupsApi } from '../../src/api/groups';
import { api } from '../helpers/mockApi';

const group = { id: 4, name: 'North India Routes', description: '', date: '2026-05-20' };

describe('groupsApi (/groups)', () => {
  it('CRUD maps to /groups and sends only name + description', async () => {
    api.get('/groups', [group]);
    api.get('/groups/4', group);
    api.post('/groups', { ...group, id: 5 }, 201);
    api.put('/groups/4', { ...group, description: 'd' });
    api.delete('/groups/4');
    expect(await groupsApi.list()).toEqual([group]);
    expect(await groupsApi.get(4)).toEqual(group);
    await groupsApi.create({ name: 'North India Routes', description: '' });
    expect(api.last('post', '/groups')?.body).toEqual({ name: 'North India Routes', description: '' });
    expect((await groupsApi.update(4, { name: group.name, description: 'd' })).date).toBe('2026-05-20');
    await groupsApi.remove(4);
    expect(api.calls('delete', '/groups/4')).toHaveLength(1);
  });
  it('memberIds -> GET /groups/:id/members', async () => {
    api.get('/groups/4/members', [1, 3, '5']);
    expect(await groupsApi.memberIds(4)).toEqual([1, 3, 5]);
  });
  it('addMembers -> POST { customerIds } and resolves to added count', async () => {
    api.post('/groups/4/members', { added: 2 });
    expect(await groupsApi.addMembers(4, [1, 2, 3])).toBe(2);
    expect(api.last('post', '/groups/4/members')?.body).toEqual({ customerIds: [1, 2, 3] });
  });
  it('removeMember -> DELETE /groups/:id/members/:customerId', async () => {
    api.delete('/groups/4/members/3');
    await groupsApi.removeMember(4, 3);
    expect(api.calls('delete', '/groups/4/members/3')).toHaveLength(1);
  });
  it('surfaces backend errors', async () => {
    api.fail('post', '/groups/4/members', 422, 'Unknown customers', [{ path: 'body.customerIds', message: 'Unknown customer 999' }]);
    await expect(groupsApi.addMembers(4, [999])).rejects.toThrow('customerIds: Unknown customer 999');
  });
});
