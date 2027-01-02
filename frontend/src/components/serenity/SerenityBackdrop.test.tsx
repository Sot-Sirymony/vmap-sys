import { act, render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '@mui/material/styles';
import { createAppTheme } from '../../theme';
import { DEFAULT_SERENITY, type SerenitySettings } from '../../types/serenity';

const theme: Record<string, unknown> = {};
vi.mock('../../context/ThemeModeContext', () => ({ useThemeSettings: () => theme }));

const { SerenityBackdrop } = await import('./SerenityBackdrop');
const { bitmap, blurCells, frostPicture } = await import('./frost');
const { ScenePicture } = await import('./ScenePicture');
const { lookBehind } = await import('./lookBehind');

function look(serenity: Partial<SerenitySettings> = {}, more: Record<string, unknown> = {}) {
  Object.assign(theme, {
    settings: { interfaceStyle: 'serenity', highContrast: false, serenity: { ...DEFAULT_SERENITY, lighting: 'DAY', ...serenity }, ...more },
    resolvedMode: 'light', backgroundImage: null, backgroundWash: 0, backgroundContrast: 100,
  });
}

const appTheme = createAppTheme({ mode: 'light', style: 'serenity' });
const scene = () => <ThemeProvider theme={appTheme}><SerenityBackdrop /></ThemeProvider>;

let decode: () => Promise<void>;
/** One colour everywhere. */
let pixel: number[] | null;
const variable = (name: string) => document.documentElement.style.getPropertyValue(name);
const pictures = (container: HTMLElement) => [...container.querySelectorAll('img')];

describe('the scene behind the app (BRD V146)', () => {
  beforeEach(() => {
    decode = () => Promise.resolve();
    pixel = [235, 245, 255, 255];
    HTMLImageElement.prototype.decode = () => decode();
    Object.defineProperty(HTMLImageElement.prototype, 'naturalWidth', { configurable: true, get: () => 1600 });
    Object.defineProperty(HTMLImageElement.prototype, 'naturalHeight', { configurable: true, get: () => 900 });
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function context(this: HTMLCanvasElement) {
      if (!pixel) return null;
      const { width, height } = this;
      return { drawImage: () => undefined, putImageData: () => undefined, createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }), getImageData: () => ({ data: Uint8ClampedArray.from({ length: width * height * 4 }, (_, i) => pixel![i % 4]) }) } as never;
    });
    URL.createObjectURL = () => 'blob:FROST';
    URL.revokeObjectURL = () => undefined;
    look();
  });
  afterEach(() => { vi.restoreAllMocks(); });

  it('shows the chosen scene, hidden from screen readers, and takes everything back when it goes', async () => {
    const { container, unmount } = render(scene());
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
    expect(variable('--sr-gradient')).toContain('linear-gradient');
    await waitFor(() => expect(pictures(container)).toHaveLength(1));
    expect(pictures(container)[0].src).toMatch(/^data:image\/svg/);
    expect(container.firstElementChild).toHaveAttribute('data-light', 'AFTERNOON');
    expect(document.documentElement.dataset.glass).toBe('');
    // The panels are set just after the picture shows, once it has been looked at.
    await waitFor(() => expect(variable('--sr-card')).toBe('65%'));
    unmount();
    expect(document.documentElement.dataset.glass).toBeUndefined();
    expect(variable('--sr-card')).toBe('');
    expect(variable('--sr-gradient')).toBe('');
  });

  it('fades from one scene to the next and keeps only the new one (FR-146-14)', async () => {
    const { container, rerender } = render(scene());
    await waitFor(() => expect(pictures(container)).toHaveLength(1));
    look({ scene: 'OCEAN_BREEZE' });
    rerender(scene());
    await waitFor(() => expect(pictures(container)).toHaveLength(2));
    expect(pictures(container)[1]).toHaveClass('serenity-backdrop__picture--arriving');
    await waitFor(() => expect(pictures(container)).toHaveLength(1), { timeout: 2500 });
  });

  it('leaves the gradient when the picture fails, with panels that are readable over anything', async () => {
    decode = () => Promise.reject(new Error('no picture'));
    const { container } = render(scene());
    await act(() => Promise.resolve());
    expect(pictures(container)).toHaveLength(0);
    expect(Number.parseInt(variable('--sr-card'), 10)).toBeGreaterThan(75);
  });

  it('makes panels more solid over a dark picture, and assumes the worst when it cannot look', async () => {
    pixel = [15, 27, 61, 255];
    const { container, rerender } = render(scene());
    await waitFor(() => expect(pictures(container)).toHaveLength(1));
    const overNight = Number.parseInt(variable('--sr-card'), 10);
    expect(overNight).toBeGreaterThan(65);
    pixel = null;
    look({ blur: 10 });
    rerender(scene());
    await waitFor(() => expect(Number.parseInt(variable('--sr-card'), 10)).toBeGreaterThanOrEqual(overNight));
    expect(variable('--sr-blur')).toBe('0.36');
  });

  it('gives way to the person’s own picture, and to High contrast (FR-146-34, FR-146-18)', async () => {
    look();
    Object.assign(theme, { backgroundImage: 'data:image/png;base64,AAAA' });
    const { container, rerender } = render(scene());
    await act(() => Promise.resolve());
    expect(container).toBeEmptyDOMElement();
    expect(document.documentElement.dataset.glass).toBe('');
    look({}, { highContrast: true });
    rerender(scene());
    expect(container).toBeEmptyDOMElement();
    expect(document.documentElement.dataset.glass).toBeUndefined();
  });

  it('waits until the window has stopped changing before it looks again', async () => {
    vi.useFakeTimers();
    render(scene());
    await act(() => vi.advanceTimersByTimeAsync(10));
    // One look reads the picture once for the text and once for the panels.
    const perLook = 2;
    const looks = vi.mocked(HTMLCanvasElement.prototype.getContext).mock.calls.length;
    vi.stubGlobal('innerWidth', 390);
    act(() => { window.dispatchEvent(new Event('resize')); window.dispatchEvent(new Event('resize')); });
    await act(() => vi.advanceTimersByTimeAsync(250));
    expect(vi.mocked(HTMLCanvasElement.prototype.getContext).mock.calls).toHaveLength(looks + perLook);
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('gives the panels one blurred picture, and the real blur when there is none (NFR-146-06)', async () => {
    const root = document.documentElement;
    const { rerender, unmount } = render(scene());
    await waitFor(() => expect(variable('--sr-frost')).toBe('url("blob:FROST")'));
    expect(variable('--sr-frost-page')).toMatch(/^url/);
    expect(root.dataset.frost).toBe('');
    look({ blur: 4 });
    rerender(scene());
    expect(root.dataset.frost).toBeUndefined();
    look({ blur: 20 });
    rerender(scene());
    await waitFor(() => expect(root.dataset.frost).toBe(''));
    look({}, { highContrast: true });
    rerender(scene());
    expect(root.dataset.frost).toBeUndefined();
    unmount();
    expect(variable('--sr-frost') + variable('--sr-frost-page')).toBe('');
  });

  it('keeps the real blur when the picture cannot be read', async () => {
    pixel = null;
    const { container } = render(scene());
    await waitFor(() => expect(pictures(container)).toHaveLength(1));
    expect(document.documentElement.dataset.frost).toBeUndefined();
  });

  it('has the colour of the panel in its picture when asked', async () => {
    const made: Blob[] = [];
    URL.createObjectURL = (blob) => { made.push(blob as Blob); return 'blob:FROST'; };
    const frost = { cells: Float32Array.from([0, 100, 200, 255, 50, 50, 50, 255]), columns: 1, rows: 2 };
    frostPicture(frost);
    frostPicture(frost, { colour: [200, 200, 200], percent: 50 });
    expect(made.map((blob) => blob.type)).toEqual(['image/bmp', 'image/bmp']);
    // After the 54 bytes of headers, blue, green, red and the opacity.
    // jsdom's Blob is read with a FileReader.
    const bytes = (blob: Blob) => new Promise<number[]>((done) => {
      const reader = new FileReader();
      reader.onload = () => done([...new Uint8Array(reader.result as ArrayBuffer).slice(54)]);
      reader.readAsArrayBuffer(blob);
    });
    const [plain, tinted] = await Promise.all(made.map(bytes));
    expect(plain).toEqual([200, 100, 0, 255, 50, 50, 50, 255, 50, 50, 50, 255, 200, 100, 0, 255]);
    expect(tinted.slice(0, 8)).toEqual([200, 150, 100, 255, 125, 125, 125, 255]);
  });

  it('writes a picture the browser can read, its first row at the top (BRD V157)', () => {
    const file = bitmap(new Uint8ClampedArray(3 * 2 * 4), 3, 2);
    const header = new DataView(file.buffer);
    expect(String.fromCharCode(file[0], file[1])).toBe('BM');
    expect([header.getUint32(2, true), header.getUint32(10, true), header.getUint32(14, true)]).toEqual([78, 54, 40]);
    expect([header.getInt32(18, true), header.getInt32(22, true), header.getUint16(28, true)]).toEqual([3, -2, 32]);
  });

  it('blurs evenly: one colour stays as it is, and a hard edge becomes a slope', () => {
    const flat = Float32Array.from({ length: 12 * 6 * 4 }, () => 90);
    blurCells(flat, 12, 6, 2);
    expect(Math.round(flat[0])).toBe(90);
    const edge = Float32Array.from({ length: 12 * 6 * 4 }, (_, i) => (Math.floor(i / 4) % 12 < 6 ? 0 : 200));
    blurCells(edge, 12, 6, 2);
    const row = Array.from({ length: 12 }, (_, x) => edge[x * 4]);
    expect(row).toEqual([...row].sort((a, b) => a - b));
    expect(row[5]).toBeGreaterThan(60);
    expect(row[6]).toBeLessThan(140);
  });

  it('sees an own picture through the layer of page colour over it', () => {
    const image = new Image();
    const view = { image, width: 1440, height: 900, blur: 28, brightness: 100, saturation: 100, focus: 50 };
    pixel = [0, 0, 0, 255];
    expect(lookBehind(view)!.page.light).toEqual([0, 0, 0]);
    const washed = lookBehind({ ...view, wash: { colour: [255, 255, 255], percent: 50, contrast: 100 } })!;
    expect(Math.round(washed.nav.dark[0])).toBe(128);
  });

  it('draws a small picture for the gallery', () => {
    const { container } = render(<ScenePicture scene="KHMER_SERENITY" lighting="NIGHT" />);
    expect(container.querySelector('img')).toHaveAttribute('alt', '');
  });

  it('moves only when nothing asks it to stand still (FR-146-32)', async () => {
    const moving = (container: HTMLElement) => container.querySelector('.scene-motion');
    pixel = [60, 80, 120, 255];
    look({ animationsEnabled: false });
    const still = render(scene());
    await waitFor(() => expect(pictures(still.container)).toHaveLength(1));
    expect(moving(still.container)).toBeNull();
    still.unmount();

    look({ animationsEnabled: true });
    const alive = render(scene());
    await waitFor(() => expect(moving(alive.container)).not.toBeNull());
    alive.unmount();

    look({ animationsEnabled: true }, { reduceMotion: true });
    const calm = render(scene());
    await waitFor(() => expect(pictures(calm.container)).toHaveLength(1));
    expect(moving(calm.container)).toBeNull();
  });
});
