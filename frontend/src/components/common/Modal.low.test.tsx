import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Modal } from './Modal';

/** V116 (FR-116-14): with the keyboard of a phone open, the bar with Save goes when it leaves too little for the fields. */
function openKeyboard(height: number) {
  const viewport = Object.assign(new EventTarget(), { height: window.innerHeight, offsetTop: 0, scale: 1 });
  vi.stubGlobal('visualViewport', viewport);
  render(<Modal title="A task" onClose={vi.fn()} footer={<button type="button">Save</button>}><input aria-label="Title" /></Modal>);
  act(() => {
    viewport.height = window.innerHeight - height;
    viewport.dispatchEvent(new Event('resize'));
  });
  return viewport;
}
const isLow = () => screen.getByRole('dialog').closest('.dialog--low, .MuiDialog-root')?.matches('.dialog--low') || document.querySelector('.dialog--low') !== null;

describe('a window above the keyboard', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('keeps its bars while there is room for the fields', () => {
    openKeyboard(300);
    expect(isLow()).toBe(false);
  });

  it('lets them scroll with the fields when there is less than 160 px, and puts them back', () => {
    const viewport = openKeyboard(window.innerHeight - 150);
    expect(isLow()).toBe(true);
    act(() => {
      viewport.height = window.innerHeight;
      viewport.dispatchEvent(new Event('resize'));
    });
    expect(isLow()).toBe(false);
  });
});
