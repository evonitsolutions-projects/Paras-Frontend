import { ApiError, apiDelete, apiGet, apiPost, apiPut, errorMessage, http, isApiError, NETWORK_ERROR_MESSAGE, onUnauthorized } from '../../src/api/http';
import { api } from '../helpers/mockApi';

describe('http client', () => {
  it('sends credentials and uses the configured base URL', () => {
    expect(http.defaults.withCredentials).toBe(true);
    expect(http.defaults.baseURL).toBe(import.meta.env.VITE_API_URL ?? '/api');
  });

  it('typed helpers return the JSON body and send method, params and body', async () => {
    api.get('/things', [{ id: 1 }]);
    api.post('/things', { id: 2 }, 201);
    api.put('/things/2', { id: 2, name: 'b' });
    api.delete('/things/2');
    expect(await apiGet('/things', { q: 'x' })).toEqual([{ id: 1 }]);
    expect(await apiPost('/things', { name: 'a' })).toEqual({ id: 2 });
    expect(await apiPut('/things/2', { name: 'b' })).toEqual({ id: 2, name: 'b' });
    await expect(apiDelete('/things/2')).resolves.toBeUndefined();
    expect(api.last('get', '/things')?.params).toEqual({ q: 'x' });
    expect(api.last('post', '/things')?.body).toEqual({ name: 'a' });
    expect(api.last('put')?.body).toEqual({ name: 'b' });
    expect(api.calls().map((c) => c.method)).toEqual(['get', 'post', 'put', 'delete']);
  });

  it('turns the backend error envelope into an ApiError', async () => {
    api.fail('post', '/cities', 409, 'Place Already Exist');
    const err = await apiPost('/cities', { name: 'Surat' }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ status: 409, code: 'CONFLICT', message: 'Place Already Exist' });
    expect(isApiError(err, 409)).toBe(true);
    expect(isApiError(err, 404)).toBe(false);
  });

  it('422: exposes field errors and names the fields in the message', async () => {
    api.fail('post', '/members', 422, 'Validation failed', [
      { path: 'body.name', message: 'Required' },
      { path: 'body.phone', message: 'Must be 10 digits' },
      { path: 'body.name', message: 'second message ignored' },
    ]);
    const err = (await apiPost('/members', {}).catch((e: unknown) => e)) as ApiError;
    expect(err.status).toBe(422);
    expect(err.fieldErrors).toEqual({ name: 'Required', phone: 'Must be 10 digits' });
    expect(err.message).toBe('name: Required, phone: Must be 10 digits');
  });

  it('errors without an envelope and network failures still become ApiErrors', async () => {
    api.get('/boom', 'oops', 500);
    await expect(apiGet('/boom')).rejects.toMatchObject({ status: 500, message: 'Request failed (500)' });
    api.networkError('/down');
    await expect(apiGet('/down')).rejects.toMatchObject({ status: 0, code: 'NETWORK_ERROR', message: NETWORK_ERROR_MESSAGE });
    await expect(apiGet('/unmocked')).rejects.toMatchObject({ status: 404 });
  });

  it('notifies unauthorized listeners on 401, except for the auth endpoints', async () => {
    const spy = vi.fn();
    const off = onUnauthorized(spy);
    api.fail('get', '/members', 401, 'Authentication required');
    api.fail('get', '/auth/me', 401, 'Authentication required');
    api.fail('post', '/auth/login', 401, 'Invalid email or password', undefined, 'INVALID_CREDENTIALS');
    await expect(apiGet('/auth/me')).rejects.toMatchObject({ status: 401 });
    await expect(apiPost('/auth/login', {})).rejects.toMatchObject({ status: 401, code: 'INVALID_CREDENTIALS' });
    expect(spy).not.toHaveBeenCalled();
    await expect(apiGet('/members')).rejects.toMatchObject({ status: 401 });
    expect(spy).toHaveBeenCalledTimes(1);
    off();
    await expect(apiGet('/members')).rejects.toMatchObject({ status: 401 });
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it('errorMessage prefers the error message and falls back otherwise', () => {
    expect(errorMessage(new ApiError(409, 'CONFLICT', 'In use'), 'x')).toBe('In use');
    expect(errorMessage('weird', 'Could not save')).toBe('Could not save');
  });
});

describe('mockApi.resource', () => {
  it('is a stateful CRUD fake', async () => {
    const state = api.resource('/cities', [{ id: 1, name: 'Surat' }]);
    expect(await apiPost('/cities', { name: 'Pune' })).toEqual({ id: 2, name: 'Pune' });
    expect(await apiPut('/cities/2', { name: 'Pune City' })).toEqual({ id: 2, name: 'Pune City' });
    expect(await apiGet('/cities/2')).toEqual({ id: 2, name: 'Pune City' });
    await apiDelete('/cities/1');
    expect(await apiGet('/cities')).toEqual([{ id: 2, name: 'Pune City' }]);
    expect(state.rows).toHaveLength(1);
    await expect(apiGet('/cities/9')).rejects.toMatchObject({ status: 404 });
  });
});
