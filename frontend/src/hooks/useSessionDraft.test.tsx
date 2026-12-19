import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clearAllDrafts, draftKey, readDraft, writeDraft } from '../utils/sessionDrafts';
import { useSessionDraft } from './useSessionDraft';

vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ user: { id: 5 } }) }));

const empty = (value: string) => value.trim() === '';

describe('useSessionDraft (V71, FR-71-18, FR-71-19)', () => {
  beforeEach(() => sessionStorage.clear());

  it('keeps what is typed, and removes it when the form is empty', () => {
    const { rerender } = renderHook(({ value }) => useSessionDraft('dream:new', value, empty), { initialProps: { value: '' } });
    rerender({ value: 'Run a marathon' });
    expect(readDraft(draftKey(5, 'dream:new'))).toBe('Run a marathon');
    rerender({ value: '' });
    expect(readDraft(draftKey(5, 'dream:new'))).toBeNull();
  });

  it('offers text left from before, and does not overwrite it until the user decides', () => {
    writeDraft(draftKey(5, 'dream:new'), 'Left from before');
    const { result, rerender } = renderHook(({ value }) => useSessionDraft('dream:new', value, empty), { initialProps: { value: '' } });
    expect(result.current.offer).toBe('Left from before');
    rerender({ value: 'x' });
    expect(readDraft(draftKey(5, 'dream:new'))).toBe('Left from before');

    let restored: string | null = null;
    act(() => { restored = result.current.restore(); });
    expect(restored).toBe('Left from before');
    expect(result.current.offer).toBeNull();
  });

  it('discards the draft on request, and writes nothing while the form is closed', () => {
    writeDraft(draftKey(5, 'obstacle:3'), 'Old');
    const { result } = renderHook(() => useSessionDraft('obstacle:3', '', empty));
    act(() => result.current.discard());
    expect(readDraft(draftKey(5, 'obstacle:3'))).toBeNull();

    renderHook(() => useSessionDraft(null, 'typed', empty));
    expect(Object.keys(sessionStorage)).toEqual([]);
  });

  it('signing out clears every draft (NFR-71-04)', () => {
    writeDraft(draftKey(5, 'dream:new'), 'A');
    sessionStorage.setItem('other', 'kept');
    clearAllDrafts();
    expect(Object.keys(sessionStorage)).toEqual(['other']);
  });
});
