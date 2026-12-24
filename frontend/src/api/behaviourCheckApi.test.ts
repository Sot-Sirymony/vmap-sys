import { afterEach, describe, expect, it, vi } from 'vitest';
import { sendBehaviourBlock } from './behaviourCheckApi';

const BLOCK = {
  script: 'OTHER' as const,
  typing: { keys: 100, holdMean: 90, holdSd: 1, holdMedian: 90, flightMean: 150, flightSd: 1, flightP10: 140, flightMedian: 150,
    flightP90: 160, pauseRate: 0, backspaceRate: 0 },
  mouse: null,
};

describe('sendBehaviourBlock (NFR-92-04)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('passes on the server answer', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ next: 'VERIFY' }), { status: 200 })));
    await expect(sendBehaviourBlock('token', BLOCK)).resolves.toBe('VERIFY');
  });

  it('treats a refusal, an empty answer or no network as "go on"', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 400 })));
    await expect(sendBehaviourBlock('token', BLOCK)).resolves.toBe('GO_ON');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 200 })));
    await expect(sendBehaviourBlock('token', BLOCK)).resolves.toBe('GO_ON');
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    await expect(sendBehaviourBlock('token', BLOCK)).resolves.toBe('GO_ON');
  });
});
