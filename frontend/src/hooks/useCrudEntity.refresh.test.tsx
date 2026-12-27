import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { ArchiveProvider } from '../context/ArchiveContext';
import { ToastProvider } from '../context/ToastContext';
import { useCrudEntity } from './useCrudEntity';

type Row = { id: number };

/** A list whose reads are answered by hand. */
function setUp() {
  const answers: ((rows: Row[]) => void)[] = [];
  const list = () => new Promise<Row[]>((resolve) => { answers.push(resolve); });
  const view = renderHook(() => useCrudEntity<Row, Row>({
    token: 'token', entityLabel: 'rows', list, create: async (_token, row) => row, update: async (_token, _id, row) => row, archive: async () => {},
  }), { wrapper: ({ children }: { children: ReactNode }) => <ToastProvider><ArchiveProvider>{children}</ArchiveProvider></ToastProvider> });
  return { view, answers };
}

describe('useCrudEntity while reading again (V120, FR-120-02)', () => {
  it('is loading before the first answer only, and refreshing after it', async () => {
    const { view, answers } = setUp();
    act(() => { void view.result.current.reload(); });
    expect(view.result.current).toMatchObject({ loading: true, refreshing: false });
    await act(async () => answers[0]([{ id: 1 }]));
    expect(view.result.current).toMatchObject({ loading: false, refreshing: false });

    act(() => { void view.result.current.reload(); });
    expect(view.result.current).toMatchObject({ loading: false, refreshing: true, items: [{ id: 1 }] });
  });

  it('drops an older answer that arrives after a newer one', async () => {
    const { view, answers } = setUp();
    act(() => { void view.result.current.reload(); });
    act(() => { void view.result.current.reload(); });
    await act(async () => answers[1]([{ id: 2 }]));
    await act(async () => answers[0]([{ id: 1 }]));
    expect(view.result.current.items).toEqual([{ id: 2 }]);
  });
});
