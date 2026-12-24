import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, BEHAVIOUR_CHECK_REQUIRED, apiClient, behaviourCheckSettled } from './apiClient';

const held = () => new Response(JSON.stringify({ code: BEHAVIOUR_CHECK_REQUIRED, detail: "Verify it's you to go on." }),
  { status: 403, headers: { 'Content-Type': 'application/problem+json' } });

/** V92 (FR-92-34): a held call is sent again after "Verify it's you", so unsaved text is not lost. */
describe('apiClient and the behaviour check', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('waits for the person to verify, then sends the same call once more', async () => {
    const fetch = vi.fn().mockResolvedValueOnce(held()).mockResolvedValueOnce(new Response(JSON.stringify({ saved: true }), { status: 200 }));
    vi.stubGlobal('fetch', fetch);
    const opened = vi.fn(() => behaviourCheckSettled(true));
    window.addEventListener(BEHAVIOUR_CHECK_REQUIRED, opened);

    await expect(apiClient('/goals', { method: 'POST', token: 't', body: JSON.stringify({ title: 'Kept' }) })).resolves.toEqual({ saved: true });
    expect(opened).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(fetch.mock.calls[1][1].body).toBe(JSON.stringify({ title: 'Kept' }));
    window.removeEventListener(BEHAVIOUR_CHECK_REQUIRED, opened);
  });

  it('gives up after signing out, and asks only once for a call', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(held()));
    const opened = () => behaviourCheckSettled(false);
    window.addEventListener(BEHAVIOUR_CHECK_REQUIRED, opened);
    await expect(apiClient('/goals', { method: 'POST', token: 't' })).rejects.toBeInstanceOf(ApiError);
    window.removeEventListener(BEHAVIOUR_CHECK_REQUIRED, opened);

    vi.stubGlobal('fetch', vi.fn().mockImplementation(() => Promise.resolve(held())));
    const again = vi.fn(() => behaviourCheckSettled(true));
    window.addEventListener(BEHAVIOUR_CHECK_REQUIRED, again);
    await expect(apiClient('/goals', { method: 'POST', token: 't' })).rejects.toMatchObject({ code: BEHAVIOUR_CHECK_REQUIRED });
    expect(again).toHaveBeenCalledTimes(1);
    window.removeEventListener(BEHAVIOUR_CHECK_REQUIRED, again);
  });
});
