import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient, clearApiCache, fetchAllPages, MAX_PAGE_SIZE, problemMessage } from './apiClient';

/**
 * The GET cache is the one piece of this layer that can show someone stale or,
 * worse, someone else's data — so its rules are pinned here: reuse within the
 * window, one request for concurrent callers, nothing survives a write, and
 * nothing crosses accounts.
 */

function jsonResponse(body: unknown) {
  return {
    ok: true,
    status: 200,
    json: () => Promise.resolve(body),
  } as unknown as Response;
}

let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  clearApiCache();
  fetchMock = vi.fn().mockResolvedValue(jsonResponse({ value: 'first' }));
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  clearApiCache();
});

describe('apiClient GET caching', () => {
  it('serves a repeated GET from the cache instead of refetching', async () => {
    await apiClient('/dreams', { token: 'token-a' });
    await apiClient('/dreams', { token: 'token-a' });

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('collapses concurrent identical GETs into one request', async () => {
    // The hierarchy pages fire several lists at once; two components asking
    // for the same one must not become two round trips.
    const [a, b] = await Promise.all([
      apiClient<{ value: string }>('/goals', { token: 'token-a' }),
      apiClient<{ value: string }>('/goals', { token: 'token-a' }),
    ]);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(a).toEqual(b);
  });

  it('keeps one account out of another account cache entry', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ value: 'account-a' }));
    fetchMock.mockResolvedValueOnce(jsonResponse({ value: 'account-b' }));

    const forA = await apiClient<{ value: string }>('/dreams', { token: 'token-a' });
    const forB = await apiClient<{ value: string }>('/dreams', { token: 'token-b' });

    expect(forA).toEqual({ value: 'account-a' });
    expect(forB).toEqual({ value: 'account-b' });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('refetches after a write, so a change is never hidden by the cache', async () => {
    await apiClient('/dreams', { token: 'token-a' });
    await apiClient('/dreams', { method: 'POST', token: 'token-a', body: '{}' });
    await apiClient('/dreams', { token: 'token-a' });

    // The GET, the POST, then the GET again: the write invalidated the entry.
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('refetches after a failed write too, since it may have changed something', async () => {
    await apiClient('/dreams', { token: 'token-a' });
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 500,
      text: () => Promise.resolve(''),
    } as unknown as Response);

    await expect(apiClient('/dreams/1', { method: 'PUT', token: 'token-a', body: '{}' })).rejects.toThrow();
    await apiClient('/dreams', { token: 'token-a' });

    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('adds the reference to a server fault so the user can report it (SEC-10-02)', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 503,
      text: () => Promise.resolve(JSON.stringify({ message: 'Try again in a moment.', reference: 'a1b2c3d4e5f6' })),
    } as unknown as Response);
    await expect(apiClient('/dreams', { token: 'token-a' })).rejects.toThrow('Try again in a moment. (Reference: a1b2c3d4e5f6)');

    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 400,
      text: () => Promise.resolve(JSON.stringify({ message: 'Fill in every field.', reference: 'a1b2c3d4e5f6' })),
    } as unknown as Response);
    await expect(apiClient('/dreams', { token: 'token-a' })).rejects.toThrow(/^Fill in every field\.$/);
  });

  it('reads an RFC 9457 problem: detail first, then the older message (V33 D-33-13)', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 403,
      text: () =>
        Promise.resolve(
          JSON.stringify({
            type: 'urn:vms:problem:step-up-required',
            title: 'Forbidden',
            status: 403,
            detail: 'Enter your code to continue.',
            reference: 'a1b2c3d4e5f6',
            code: 'STEP_UP_REQUIRED',
            action: 'TOTP',
          }),
        ),
    } as unknown as Response);
    const refused = apiClient('/account/export', { token: 'token-a' });
    await expect(refused).rejects.toThrow(/^Enter your code to continue\.$/);
    await expect(refused).rejects.toMatchObject({ status: 403, code: 'STEP_UP_REQUIRED', action: 'TOTP' });

    expect(problemMessage({ detail: 'New text', message: 'Old text' })).toBe('New text');
    expect(problemMessage({ message: 'Old text', error: 'Bad Request' })).toBe('Old text');
    expect(problemMessage({ title: 'Not Found' })).toBe('Not Found');
    expect(problemMessage({})).toBeUndefined();
    expect(problemMessage(null)).toBeUndefined();
  });

  it('reads every page of a paged list, largest pages first (V33 D-33-9)', async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ content: [1, 2], last: false }))
      .mockResolvedValueOnce(jsonResponse({ content: [3], last: true }));

    await expect(fetchAllPages<number>('/tasks?includeArchived=false', 'token-a')).resolves.toEqual([1, 2, 3]);

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(String(fetchMock.mock.calls[0][0])).toMatch(new RegExp(`/tasks\\?includeArchived=false&page=0&size=${MAX_PAGE_SIZE}$`));
    expect(String(fetchMock.mock.calls[1][0])).toMatch(/&page=1&size=200$/);
  });

  it('stops at an empty page and adds a query string when there is none', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ content: [], last: false }));

    await expect(fetchAllPages<number>('/progress-logs', 'token-a')).resolves.toEqual([]);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0][0])).toMatch(/\/progress-logs\?page=0&size=200$/);
  });

  it('asks for the pages after the first side by side (V130)', async () => {
    let waiting = 0;
    let most = 0;
    fetchMock.mockImplementation(async (url: string) => {
      const page = Number(/page=(\d+)/.exec(String(url))?.[1]);
      most = Math.max(most, ++waiting);
      await Promise.resolve();
      waiting--;
      return jsonResponse({ content: [page], last: page === 3, totalPages: 4 });
    });

    await expect(fetchAllPages<number>('/tasks', 'token-a')).resolves.toEqual([0, 1, 2, 3]);
    expect(most).toBe(3);
  });

  describe('a list of several pages, read again', () => {
    const asked: number[] = [];
    let pages = 3;
    let broken: number | null = null;
    beforeEach(() => {
      localStorage.clear();
      asked.length = 0;
      pages = 3;
      broken = null;
      fetchMock.mockImplementation(async (url: string) => {
        const page = Number(/page=(\d+)/.exec(String(url))?.[1]);
        asked.push(page);
        if (page === broken) return { ok: false, status: 400, text: () => Promise.resolve('{}') } as unknown as Response;
        return jsonResponse({ content: page < pages ? [page] : [], last: page >= pages - 1, totalPages: pages });
      });
    });
    const again = () => { clearApiCache(); asked.length = 0; return fetchAllPages<number>('/tasks', 'token-a'); };

    it('asks for all pages at once, each of them once', async () => {
      await again();
      const answer = again();
      await Promise.resolve();
      expect([...asked].sort()).toEqual([0, 1, 2]);
      await expect(answer).resolves.toEqual([0, 1, 2]);
      expect(asked).toHaveLength(3);
    });

    it('is right when the list became longer or shorter meanwhile', async () => {
      await again();
      pages = 5;
      await expect(again()).resolves.toEqual([0, 1, 2, 3, 4]);
      expect(asked).toHaveLength(5);
      pages = 1;
      await expect(again()).resolves.toEqual([0]);
      await expect(again()).resolves.toEqual([0]);
      expect(asked).toEqual([0]);
    });

    it('a page that fails is a failure only when the list still has that page', async () => {
      await again();
      broken = 2;
      await expect(again()).rejects.toThrow();
      pages = 2;
      await expect(again()).resolves.toEqual([0, 1]);
    });

    it('works without what it remembered, or with nonsense there', async () => {
      localStorage.setItem('vms.listPages', '{"/tasks":"many"}');
      await expect(again()).resolves.toEqual([0, 1, 2]);
      localStorage.setItem('vms.listPages', 'not json');
      await expect(again()).resolves.toEqual([0, 1, 2]);
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('full'); });
      localStorage.removeItem('vms.listPages');
      await expect(again()).resolves.toEqual([0, 1, 2]);
      vi.restoreAllMocks();
    });
  });

  it('does not leave a failed GET cached', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 500,
      text: () => Promise.resolve('boom'),
    } as unknown as Response);

    await expect(apiClient('/dreams', { token: 'token-a' })).rejects.toThrow('VMS is not ready. Wait a minute and try again.');
    await apiClient('/dreams', { token: 'token-a' });

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('refetches once the entry has aged out', async () => {
    vi.useFakeTimers();
    await apiClient('/dreams', { token: 'token-a' });
    vi.advanceTimersByTime(31_000);
    await apiClient('/dreams', { token: 'token-a' });

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
