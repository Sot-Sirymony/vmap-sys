import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { bySortOrder, movedMessage, moveKey, orderWithin, saveMove } from './reorder';

/** V116 (WP4): the order of a list without dragging. */
describe('saveMove (FR-116-18)', () => {
  it('sends the whole new order, says the new place, and takes it back whole', async () => {
    const send = vi.fn().mockResolvedValue(true);
    const done = await saveMove([1, 2, 3, 4], 4, 2, send);
    expect(send).toHaveBeenLastCalledWith([1, 4, 2, 3]);
    expect(done).toMatchObject({ position: 2, count: 4 });
    if (done) await done.undo();
    expect(send).toHaveBeenLastCalledWith([1, 2, 3, 4]);
  });

  it('answers false for a refused order, an unknown record and its own place', async () => {
    const send = vi.fn().mockResolvedValue(false);
    expect(await saveMove([1, 2], 1, 2, send)).toBe(false);
    expect(await saveMove([1, 2], 1, 9, send)).toBe(false);
    expect(await saveMove([1, 2], 1, 1, send)).toBe(false);
    expect(send).toHaveBeenCalledTimes(1);
  });

  it('puts the place in words', () => {
    expect(movedMessage(-1, 2, 5)).toBe('Moved up. Now 2 of 5.');
    expect(movedMessage(1, 3, 5)).toBe('Moved down. Now 3 of 5.');
  });
});

describe('orderWithin', () => {
  const one = (id: number, parent: number, sortOrder?: number, archived = false) => ({ id, parent, sortOrder, archived });
  const order = orderWithin([one(1, 7, 2), one(2, 7, 1), one(3, 8, 0), one(4, 7), one(5, 7, 0, true)], (item) => item.parent, bySortOrder);

  it('keeps the live records of one parent together, one without a place last', () => {
    expect(order.siblings(1)).toEqual([2, 1, 4]);
    expect(order.siblings(5)).toEqual([]);
  });

  it('lets a record move only among them', () => {
    expect(order.canDrag(1)).toBe(true);
    expect(order.canDrag(3)).toBe(false);
    expect(order.canDrop(1, 2)).toBe(true);
    expect(order.canDrop(1, 1)).toBe(false);
    expect(order.canDrop(1, 3)).toBe(false);
    expect(order.canDrop(1, 5)).toBe(false);
    expect(order.canDrop(5, 5)).toBe(false);
  });
});

describe('moveKey (FR-116-17)', () => {
  const seen = vi.fn();
  const press = (element: HTMLElement, init: object) => {
    seen.mockClear();
    fireEvent.keyDown(element, { altKey: true, ...init });
    return seen.mock.calls[0][0];
  };

  it('takes Alt and an arrow on a row and its buttons, and leaves a field its own keys', () => {
    render(
      <div data-testid="row" role="row" tabIndex={-1} onKeyDown={(event) => seen(moveKey(event))}>
        <button type="button">more</button><input aria-label="name" /><input type="checkbox" aria-label="tick" /><div role="combobox" aria-label="status" tabIndex={0} aria-expanded="false" aria-controls="x" />
      </div>,
    );
    expect(press(screen.getByTestId('row'), { key: 'ArrowUp' })).toBe(-1);
    expect(press(screen.getByRole('button'), { key: 'ArrowDown' })).toBe(1);
    expect(press(screen.getByRole('checkbox'), { key: 'ArrowDown' })).toBe(1);
    expect(press(screen.getByRole('textbox'), { key: 'ArrowDown' })).toBeNull();
    expect(press(screen.getByRole('combobox'), { key: 'ArrowDown' })).toBeNull();
    expect(press(screen.getByTestId('row'), { key: 'ArrowDown', altKey: false })).toBeNull();
    expect(press(screen.getByTestId('row'), { key: 'ArrowDown', ctrlKey: true })).toBeNull();
    expect(press(screen.getByTestId('row'), { key: 'Home' })).toBeNull();
  });
});
