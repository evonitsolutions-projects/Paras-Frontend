import { act, renderHook, waitFor } from '@testing-library/react';
import { useAsync } from '../../src/hooks/useAsync';
import { apiGet } from '../../src/api/http';
import { api } from '../helpers/mockApi';

describe('useAsync', () => {
  it('loads, exposes data, and reloads', async () => {
    api.get('/x', [1]);
    const { result } = renderHook(() => useAsync(() => apiGet<number[]>('/x'), []));
    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.data).toEqual([1]));
    expect(result.current.loading).toBe(false);
    api.get('/x', [1, 2]);
    await act(() => result.current.reload());
    expect(result.current.data).toEqual([1, 2]);
  });

  it('exposes the ApiError of a failed load', async () => {
    api.fail('get', '/x', 409, 'Nope');
    const { result } = renderHook(() => useAsync(() => apiGet('/x'), []));
    await waitFor(() => expect(result.current.error?.message).toBe('Nope'));
    expect(result.current.loading).toBe(false);
  });

  it('ignores a superseded load when deps change', async () => {
    let resolveFirst: (v: string) => void = () => {};
    const first = new Promise<string>((r) => { resolveFirst = r; });
    const { result, rerender } = renderHook(({ k }) => useAsync(() => (k === 1 ? first : Promise.resolve('second')), [k]), { initialProps: { k: 1 } });
    rerender({ k: 2 });
    await waitFor(() => expect(result.current.data).toBe('second'));
    await act(async () => { resolveFirst('first'); await first; });
    expect(result.current.data).toBe('second');
  });
});
