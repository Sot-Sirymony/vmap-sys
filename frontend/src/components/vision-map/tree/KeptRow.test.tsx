import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { useLatestCallbacks } from '../../../hooks/useLatestCallbacks';
import { KeptRow, sameShown } from './KeptRow';

describe('KeptRow (V122, NFR-122-04)', () => {
  it('compares records by their fields, because a plan read again brings new objects', () => {
    expect(sameShown(['a', { id: 1, title: 'x' }], ['a', { id: 1, title: 'x' }])).toBe(true);
    expect(sameShown([{ id: 1, title: 'x' }], [{ id: 1, title: 'y' }])).toBe(false);
    expect(sameShown([{ id: 1 }], [{ id: 1, title: 'y' }])).toBe(false);
    expect(sameShown([null], [{ id: 1 }])).toBe(false);
    expect(sameShown(['a'], ['a', 'b'])).toBe(false);
  });

  it('draws a row only when it changed, and its handler still works with the newest state', async () => {
    const drawn = vi.fn();
    const seen = vi.fn();
    function Plan() {
      const [count, setCount] = useState(0);
      const act = useLatestCallbacks({ press: () => { seen(count); setCount(count + 1); } });
      return (
        <KeptRow shown={[{ id: 1 }]}>
          {() => {
            drawn();
            return <button type="button" onClick={() => act.press()}>Press</button>;
          }}
        </KeptRow>
      );
    }
    render(<Plan />);
    await userEvent.click(screen.getByRole('button'));
    await userEvent.click(screen.getByRole('button'));
    expect(drawn).toHaveBeenCalledTimes(1);
    expect(seen.mock.calls).toEqual([[0], [1]]);
  });
});
