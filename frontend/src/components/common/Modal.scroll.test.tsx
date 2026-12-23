import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Modal } from './Modal';

let resized: (() => void) | undefined;

/** jsdom lays nothing out, so the sizes are given here. */
function showSheet(children: React.ReactNode, contentHeight: number) {
  vi.stubGlobal('ResizeObserver', class {
    constructor(callback: () => void) {
      resized = callback;
    }
    observe() {}
    unobserve() {}
    disconnect() {}
  });
  render(<Modal title="Long list" onClose={() => undefined}>{children}</Modal>);
  const content = screen.getByRole('dialog').querySelector('.MuiDialogContent-root') as HTMLElement;
  Object.defineProperty(content, 'scrollHeight', { value: contentHeight });
  Object.defineProperty(content, 'clientHeight', { value: 300 });
  act(() => resized?.());
  return content;
}

describe('Modal: scrolling from the keyboard', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('lets the keyboard reach a long sheet that has nothing to focus', () => {
    expect(showSheet(<p>Many lines</p>, 900)).toHaveAttribute('tabindex', '0');
  });

  it('adds no extra stop when a field is inside or nothing scrolls', () => {
    expect(showSheet(<button type="button">Save</button>, 900)).not.toHaveAttribute('tabindex');
  });

  it('adds no extra stop to a short sheet', () => {
    expect(showSheet(<p>One line</p>, 300)).not.toHaveAttribute('tabindex');
  });
});
