import { citiesApi } from '../../src/api/cities';
import { api } from '../helpers/mockApi';

describe('citiesApi (/cities)', () => {
  it('lists the places', async () => {
    api.get('/cities', [{ id: 1, name: 'Surat' }, { id: 2, name: 'Pune' }]);
    expect(await citiesApi.list()).toEqual([{ id: 1, name: 'Surat' }, { id: 2, name: 'Pune' }]);
  });
  it('adds, renames and deletes a place', async () => {
    api.post('/cities', { id: 3, name: 'Hubli' }, 201);
    api.put('/cities/3', { id: 3, name: 'Hubballi' });
    api.delete('/cities/3');
    expect(await citiesApi.create({ name: 'Hubli' })).toEqual({ id: 3, name: 'Hubli' });
    expect(api.last('post', '/cities')?.body).toEqual({ name: 'Hubli' });
    expect((await citiesApi.update(3, { name: 'Hubballi' })).name).toBe('Hubballi');
    await citiesApi.remove(3);
    expect(api.calls('delete', '/cities/3')).toHaveLength(1);
  });
  it('rejects a duplicate place with the backend 409 message', async () => {
    api.fail('post', '/cities', 409, 'Place Already Exist');
    await expect(citiesApi.create({ name: ' surat ' })).rejects.toThrow('Place Already Exist');
  });
});
