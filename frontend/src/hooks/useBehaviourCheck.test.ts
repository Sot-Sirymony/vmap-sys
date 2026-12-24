import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BehaviourStatus } from '../types/behaviourCheck';

vi.mock('../api/behaviourCheckApi', () => ({
  getBehaviourStatus: vi.fn(),
  sendBehaviourBlock: vi.fn(),
}));

const api = await import('../api/behaviourCheckApi');
const { useBehaviourCheck, SEND_EVERY_MS, STATUS_EVERY_MS } = await import('./useBehaviourCheck');

const COLLECTING: BehaviourStatus = {
  visible: true, available: true, state: 'LEARNING', learningPercent: 10, pausedUntil: null, collect: true,
  sessionLearns: true, verifyRequired: false, textVersion: '92.0.0-1',
};

function typeKeys(count: number) {
  for (let index = 0; index < count; index += 1) {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'a' }));
    window.dispatchEvent(new KeyboardEvent('keyup', { key: 'a' }));
  }
}

describe('useBehaviourCheck (FR-92-10 to FR-92-12, NFR-92-03)', () => {
  beforeEach(() => {
    vi.mocked(api.getBehaviourStatus).mockReset().mockResolvedValue(COLLECTING);
    vi.mocked(api.sendBehaviourBlock).mockReset().mockResolvedValue('GO_ON');
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('sends nothing without a token or while it may not collect', async () => {
    const { rerender } = renderHook(({ token }) => useBehaviourCheck(token), { initialProps: { token: null as string | null } });
    typeKeys(100);
    expect(api.getBehaviourStatus).not.toHaveBeenCalled();

    vi.mocked(api.getBehaviourStatus).mockResolvedValue({ ...COLLECTING, collect: false });
    rerender({ token: 'token' });
    await waitFor(() => expect(api.getBehaviourStatus).toHaveBeenCalled());
    typeKeys(100);
    expect(api.sendBehaviourBlock).not.toHaveBeenCalled();
  });

  it('sends one block of summary numbers after 100 key presses, then at most one a minute', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { result } = renderHook(() => useBehaviourCheck('token'));
    await waitFor(() => expect(result.current.collecting).toBe(true));

    typeKeys(100);
    await waitFor(() => expect(api.sendBehaviourBlock).toHaveBeenCalledTimes(1));
    const [token, block] = vi.mocked(api.sendBehaviourBlock).mock.calls[0];
    expect(token).toBe('token');
    expect(block.script).toBe('OTHER');
    expect(block.typing.keys).toBe(100);
    expect(block.mouse).toBeNull();

    typeKeys(100);
    expect(api.sendBehaviourBlock).toHaveBeenCalledTimes(1);
    await act(async () => {
      vi.advanceTimersByTime(SEND_EVERY_MS / 2);
    });
    expect(api.sendBehaviourBlock).toHaveBeenCalledTimes(1);
    await act(async () => {
      vi.advanceTimersByTime(SEND_EVERY_MS / 2 + 15_000);
    });
    await waitFor(() => expect(api.sendBehaviourBlock).toHaveBeenCalledTimes(2));
  });

  it('asks again after "stop", and shows "verify" when the server asks for it', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.mocked(api.sendBehaviourBlock).mockResolvedValueOnce('VERIFY').mockResolvedValueOnce('STOP');
    const { result } = renderHook(() => useBehaviourCheck('token'));
    await waitFor(() => expect(result.current.collecting).toBe(true));

    typeKeys(100);
    await waitFor(() => expect(result.current.verifyRequired).toBe(true));

    vi.mocked(api.getBehaviourStatus).mockResolvedValue({ ...COLLECTING, collect: false });
    await act(async () => {
      vi.advanceTimersByTime(SEND_EVERY_MS + 15_000);
    });
    typeKeys(100);
    await waitFor(() => expect(api.sendBehaviourBlock).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(result.current.collecting).toBe(false));
  });

  it('asks for the status again every few minutes, and a failed answer means no collecting', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { result } = renderHook(() => useBehaviourCheck('token'));
    await waitFor(() => expect(result.current.collecting).toBe(true));

    vi.mocked(api.getBehaviourStatus).mockRejectedValue(new Error('offline'));
    await act(async () => {
      vi.advanceTimersByTime(STATUS_EVERY_MS + 10);
    });
    await waitFor(() => expect(result.current.collecting).toBe(false));
    expect(result.current.status).toBeNull();
  });

  it('forgets half-typed blocks when the window loses focus', async () => {
    const { result } = renderHook(() => useBehaviourCheck('token'));
    await waitFor(() => expect(result.current.collecting).toBe(true));
    typeKeys(60);
    window.dispatchEvent(new Event('blur'));
    typeKeys(60);
    window.dispatchEvent(new MouseEvent('pointermove', { clientX: 1, clientY: 1 }));
    window.dispatchEvent(new MouseEvent('pointerdown', { clientX: 1, clientY: 1 }));
    window.dispatchEvent(new MouseEvent('pointerup', { clientX: 1, clientY: 1 }));
    expect(api.sendBehaviourBlock).not.toHaveBeenCalled();
  });
});
