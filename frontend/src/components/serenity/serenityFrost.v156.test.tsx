import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { View } from './lookBehind';
import { useFrost } from './useFrost';

/** BRD V156: the frosted pictures are short addresses, and each one is given back. */
const root = document.documentElement;
const frost = () => root.style.getPropertyValue('--sr-frost');
const page = () => root.style.getPropertyValue('--sr-frost-page');
const settle = () => act(() => new Promise<void>((done) => { setTimeout(done, 0); }));

let alive: Set<string>;
let waiting: (() => void)[] | null;
let readable: boolean;

const view = (more: Partial<View> = {}): View => ({ image: new Image(), width: 400, height: 300, blur: 24, brightness: 100, saturation: 100, focus: 50, ...more });

beforeEach(() => {
  alive = new Set();
  waiting = null;
  readable = true;
  let count = 0;
  URL.createObjectURL = () => {
    const address = `blob:${++count}`;
    alive.add(address);
    return address;
  };
  URL.revokeObjectURL = (address) => { alive.delete(address); };
  // The pictures are read before they are shown; `waiting` holds that reading back.
  HTMLImageElement.prototype.decode = function decode(this: HTMLImageElement) {
    if (!this.src.startsWith('blob:')) return Promise.resolve();
    if (waiting) return new Promise<void>((done) => { waiting!.push(done); });
    return readable ? Promise.resolve() : Promise.reject(new Error('unreadable'));
  };
  Object.defineProperty(HTMLImageElement.prototype, 'naturalWidth', { configurable: true, get: () => 1600 });
  Object.defineProperty(HTMLImageElement.prototype, 'naturalHeight', { configurable: true, get: () => 900 });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function context(this: HTMLCanvasElement) {
    const { width, height } = this;
    return { drawImage: () => undefined, putImageData: () => undefined, createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }), getImageData: () => ({ data: new Uint8ClampedArray(width * height * 4) }) } as never;
  });
});
afterEach(() => { vi.restoreAllMocks(); });

type Props = { view: View | null; surface: string };
const frosted = (first: View | null = view()) => renderHook((props: Props) => useFrost(props.view, props.surface, 65), { initialProps: { view: first, surface: '#ffffff' } });

describe('the addresses of the frosted pictures (BRD V156)', () => {
  it('puts short addresses on the page and gives back the ones they replace', async () => {
    const { rerender, unmount } = frosted();
    await settle();
    expect([frost(), page()]).toEqual(['url("blob:1")', 'url("blob:2")']);
    rerender({ view: view(), surface: '#ffffff' });
    await settle();
    expect(frost()).toBe('url("blob:3")');
    expect([...alive]).toEqual(['blob:3', 'blob:4']);
    unmount();
    expect(frost() + page()).toBe('');
    expect(alive.size).toBe(0);
  });

  it('never keeps a panel in the other mode’s colour while the new picture is made', async () => {
    const shown = view();
    const { rerender, unmount } = frosted(shown);
    await settle();
    waiting = [];
    rerender({ view: shown, surface: '#000000' });
    expect(frost() + page()).toBe('');
    expect(root.dataset.frost).toBeUndefined();
    await act(async () => { waiting!.forEach((done) => done()); });
    await settle();
    expect(root.dataset.frost).toBe('');
    unmount();
    expect(alive.size).toBe(0);
  });

  it('drops a picture that arrives after the glass was turned off', async () => {
    waiting = [];
    const { rerender } = frosted();
    rerender({ view: null, surface: '#ffffff' });
    await act(async () => { waiting!.forEach((done) => done()); });
    await settle();
    expect(frost()).toBe('');
    expect(alive.size).toBe(0);
  });

  it('leaves the panels their own blur when a picture cannot be read', async () => {
    readable = false;
    frosted();
    await settle();
    expect(root.dataset.frost).toBeUndefined();
    expect(alive.size).toBe(0);
  });
});
