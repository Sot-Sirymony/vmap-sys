import { act, renderHook } from '@testing-library/react';
import { StrictMode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clearAllDrafts, draftKey, readDraft, writeDraft } from '../utils/sessionDrafts';
import { useFormDraft } from './useFormDraft';

const person = vi.hoisted(() => ({ id: 5 }));
vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ user: person }) }));

type Values = { dreamId: string; title: string };
type Props = { values: Values; id?: number | null; open?: boolean };
const onRestore = vi.fn();
const EMPTY: Values = { dreamId: '', title: '' };
const kept = (record: number | 'new' = 'new') => readDraft<Values>(draftKey(person.id, `goal:${record}`));

function openForm(initialProps: Props) {
  return renderHook(({ values, id = null, open = true }: Props) => useFormDraft({
    name: 'goal', id, open, values, onRestore, counts: ({ dreamId: _filledIn, ...typed }) => typed,
  }), { initialProps, wrapper: StrictMode });
}

describe('useFormDraft (FR-98-13 to FR-98-17)', () => {
  beforeEach(() => {
    sessionStorage.clear();
    onRestore.mockClear();
    person.id = 5;
  });

  it('keeps nothing for what the form fills in by itself, or for spaces', () => {
    const { rerender } = openForm({ values: { dreamId: '', title: 'From a link' } });
    rerender({ values: { dreamId: '3', title: 'From a link ' } });
    expect(sessionStorage).toHaveLength(0);
  });

  it('keeps what was typed when the form closes, and offers it on the next opening of the same form', () => {
    const { rerender, result } = openForm({ values: EMPTY });
    rerender({ values: { dreamId: '3', title: 'Save a deposit' } });
    rerender({ values: EMPTY, open: false });
    expect(kept()).toEqual({ dreamId: '3', title: 'Save a deposit' });

    rerender({ values: { dreamId: '8', title: 'Goal B' }, id: 8 });
    expect(result.current.offered).toBe(false);
    rerender({ values: EMPTY, open: false });
    rerender({ values: EMPTY });
    expect(result.current.offered).toBe(true);
    act(() => result.current.restore());
    expect(onRestore).toHaveBeenCalledExactlyOnceWith({ dreamId: '3', title: 'Save a deposit' });
    expect(result.current.offered).toBe(false);
  });

  it('removes the draft when the text is taken out again', () => {
    const { rerender } = openForm({ values: EMPTY });
    rerender({ values: { ...EMPTY, title: 'Save' } });
    rerender({ values: EMPTY });
    expect(kept()).toBeNull();
  });

  it('counts every change of a saved record, and offers nothing that is the same as the record', () => {
    const saved = { dreamId: '3', title: 'Goal B' };
    writeDraft(draftKey(5, 'goal:8'), saved);
    const { rerender, result } = openForm({ values: saved, id: 8 });
    expect(result.current.offered).toBe(false);
    expect(kept(8)).toBeNull();
    rerender({ values: { dreamId: '4', title: 'Goal B' }, id: 8 });
    expect(kept(8)).toEqual({ dreamId: '4', title: 'Goal B' });
  });

  it('keeps the newest text when the person types without answering the bar', () => {
    writeDraft(draftKey(5, 'goal:new'), { ...EMPTY, title: 'Old' });
    const { rerender, result } = openForm({ values: EMPTY });
    expect(kept()?.title).toBe('Old');
    rerender({ values: { ...EMPTY, title: 'New' } });
    expect(result.current.offered).toBe(true);
    expect(kept()?.title).toBe('New');
    act(() => result.current.discard());
    expect(result.current.offered).toBe(false);
    expect(kept()?.title).toBe('New');
  });

  it('discards for good', () => {
    writeDraft(draftKey(5, 'goal:new'), { ...EMPTY, title: 'Old' });
    const { result } = openForm({ values: EMPTY });
    act(() => result.current.discard());
    expect(kept()).toBeNull();
  });

  it('forgets the text after a save, also when the form has closed or starts again', () => {
    const { rerender, result } = openForm({ values: EMPTY });
    rerender({ values: { ...EMPTY, title: 'First' } });
    const saved = result.current.saving();
    rerender({ values: { dreamId: '3', title: '' } });
    act(() => saved());
    expect(kept()).toBeNull();

    rerender({ values: { dreamId: '3', title: 'Second' } });
    const savedSecond = result.current.saving();
    rerender({ values: EMPTY, open: false });
    expect(kept()).not.toBeNull();
    act(() => savedSecond());
    expect(kept()).toBeNull();
  });

  it('is gone after signing out, and never offered to another account (FR-98-16)', () => {
    const { rerender } = openForm({ values: EMPTY });
    rerender({ values: { ...EMPTY, title: 'Mine' } });
    person.id = 6;
    expect(openForm({ values: EMPTY }).result.current.offered).toBe(false);
    clearAllDrafts();
    expect(sessionStorage).toHaveLength(0);
  });
});
