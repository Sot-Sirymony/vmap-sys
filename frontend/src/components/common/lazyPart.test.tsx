import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Suspense, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { lazyPart } from './lazyPart';

function Counter() {
  const [count, setCount] = useState(0);
  return <button onClick={() => setCount(count + 1)}>{`Pressed ${count}`}</button>;
}

/** V100 (FR-100-16, FR-100-17). */
describe('lazyPart', () => {
  it('draws a part at once when its file was fetched in advance', async () => {
    const Part = lazyPart(async () => ({ default: Counter }));
    await Part.preload();
    render(<Suspense fallback="Loading"><Part /></Suspense>);
    expect(screen.getByRole('button', { name: 'Pressed 0' })).toBeInTheDocument();
  });

  it('keeps what was entered when it is drawn again after its file arrived', async () => {
    const Part = lazyPart(async () => ({ default: Counter }));
    const page = <Suspense fallback="Loading"><Part /></Suspense>;
    const { rerender } = render(page);
    await userEvent.click(await screen.findByRole('button', { name: 'Pressed 0' }));
    await act(() => Part.preload());
    rerender(<Suspense fallback="Loading"><Part /></Suspense>);
    expect(screen.getByRole('button', { name: 'Pressed 1' })).toBeInTheDocument();
  });

  it('a failed fetch in advance is left for when the part opens', async () => {
    const load = vi.fn(async () => ({ default: Counter }));
    load.mockRejectedValueOnce(new Error('gone'));
    const Part = lazyPart(load);
    await expect(Part.preload()).resolves.toBeUndefined();
    render(<Suspense fallback="Loading"><Part /></Suspense>);
    expect(await screen.findByRole('button', { name: 'Pressed 0' })).toBeInTheDocument();
  });
});
