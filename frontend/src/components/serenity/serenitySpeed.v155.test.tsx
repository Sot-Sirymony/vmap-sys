import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '@mui/material/styles';
import { createAppTheme } from '../../theme';
import { DEFAULT_SERENITY, type SerenitySettings } from '../../types/serenity';
import { adjust, extremesOf, luminance, over, type Rgb } from '../../utils/serenitySurfaces';

/** BRD V155: Serenity does less work, and what it calculates is the same to the last digit. */
const theme: Record<string, unknown> = {};
vi.mock('../../context/ThemeModeContext', () => ({ useThemeSettings: () => theme }));

const { SerenityBackdrop } = await import('./SerenityBackdrop');
const { seenThrough } = await import('./lookBehind');

/** Numbers that look random and are the same on each run. */
function noise(length: number): Uint8ClampedArray {
  let seed = 7;
  return Uint8ClampedArray.from({ length }, () => {
    seed = (seed * 48271) % 2147483647;
    return seed % 256;
  });
}

let pixels: (length: number) => Uint8ClampedArray;

function canvases() {
  return vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function context(this: HTMLCanvasElement) {
    const { width, height } = this;
    return { drawImage: () => undefined, putImageData: () => undefined, createImageData: (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }), getImageData: () => ({ data: pixels(width * height * 4) }) } as never;
  });
}

beforeEach(() => {
  pixels = noise;
  HTMLImageElement.prototype.decode = () => Promise.resolve();
  Object.defineProperty(HTMLImageElement.prototype, 'naturalWidth', { configurable: true, get: () => 1600 });
  Object.defineProperty(HTMLImageElement.prototype, 'naturalHeight', { configurable: true, get: () => 900 });
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

/** The calculations as V146 had them: the reference. */
function v146Adjust(colour: Rgb, brightness: number, saturation: number): Rgb {
  const [r, g, b] = colour.map((channel) => Math.min(255, channel * (brightness / 100)));
  const s = saturation / 100;
  const grey = 0.213 * r + 0.715 * g + 0.072 * b;
  return [r, g, b].map((channel) => Math.min(255, Math.max(0, grey + (channel - grey) * s))) as unknown as Rgb;
}

function v146Extremes(data: Uint8ClampedArray, width: number, height: number, soften: boolean) {
  const at = (x: number, y: number): Rgb => {
    const i = (Math.min(height - 1, Math.max(0, y)) * width + Math.min(width - 1, Math.max(0, x))) * 4;
    return [data[i], data[i + 1], data[i + 2]];
  };
  const soft = (x: number, y: number): Rgb => {
    if (!soften) return at(x, y);
    const sum = [0, 0, 0];
    for (let dy = -1; dy <= 1; dy += 1) {
      for (let dx = -1; dx <= 1; dx += 1) {
        const weight = (2 - Math.abs(dx)) * (2 - Math.abs(dy)) / 16;
        at(x + dx, y + dy).forEach((channel, i) => { sum[i] += channel * weight; });
      }
    }
    return sum as unknown as Rgb;
  };
  let dark: Rgb = [255, 255, 255];
  let light: Rgb = [0, 0, 0];
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const cell = soft(x, y);
      if (luminance(cell) < luminance(dark)) dark = cell;
      if (luminance(cell) > luminance(light)) light = cell;
    }
  }
  return { dark, light };
}

describe('the same values as before (FR-155-01)', () => {
  const data = noise(40 * 30 * 4);
  const colours = Array.from({ length: 300 }, (_, i): Rgb => [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]]);

  it.each([[100, 100], [60, 140], [125, 40], [100, 120]])('changes colours at brightness %i and saturation %i', (brightness, saturation) => {
    for (const colour of colours) expect(adjust(colour, brightness, saturation)).toEqual(v146Adjust(colour, brightness, saturation));
  });

  it.each([true, false])('finds the darkest and lightest place, softened: %s', (soften) => {
    expect(extremesOf(data, 40, 30, { left: 0, top: 0, right: 40, bottom: 30 }, soften)).toEqual(v146Extremes(data, 40, 30, soften));
  });

  it.each([undefined, { colour: [20, 30, 50] as Rgb, percent: 35, contrast: 130 }])('sees the picture through the sliders, with the wash %o', (wash) => {
    canvases();
    const seen = seenThrough({ image: new Image(), width: 400, height: 300, blur: 24, brightness: 85, saturation: 130, focus: 50, wash }, 20, 15)!;
    const read = noise(20 * 15 * 4);
    const expected = new Float32Array(read.length);
    for (let i = 0; i < read.length; i += 4) {
      let colour: Rgb = [read[i], read[i + 1], read[i + 2]];
      if (wash) {
        colour = over(wash.colour, colour, wash.percent);
        colour = colour.map((channel) => Math.min(255, Math.max(0, (channel - 127.5) * (wash.contrast / 100) + 127.5))) as unknown as Rgb;
      }
      expected.set(v146Adjust(v146Adjust(colour, 85, 130), 100, 120), i);
    }
    expect(seen).toEqual(expected);
  });

  it('reads a picture once for each size, whatever the sliders say (FR-155-02)', () => {
    const context = canvases();
    const view = { image: new Image(), width: 400, height: 300, blur: 24, brightness: 100, saturation: 100, focus: 50 };
    seenThrough(view, 20, 15);
    seenThrough({ ...view, brightness: 80 }, 20, 15);
    expect(context).toHaveBeenCalledTimes(1);
    seenThrough({ ...view, width: 500 }, 20, 15);
    expect(context).toHaveBeenCalledTimes(2);
  });
});

function look(serenity: Partial<SerenitySettings> = {}) {
  Object.assign(theme, {
    settings: { interfaceStyle: 'serenity', highContrast: false, serenity: { ...DEFAULT_SERENITY, lighting: 'DAY', ...serenity } },
    resolvedMode: 'light', backgroundImage: null, backgroundWash: 0, backgroundContrast: 100,
  });
}

describe('when the frosted picture is made', () => {
  const appTheme = createAppTheme({ mode: 'light', style: 'serenity' });
  const scene = () => <ThemeProvider theme={appTheme}><SerenityBackdrop /></ThemeProvider>;
  let made: ReturnType<typeof vi.spyOn>;
  const wait = (milliseconds: number) => act(() => vi.advanceTimersByTimeAsync(milliseconds));
  const resize = async (width: number, height: number) => {
    vi.stubGlobal('innerWidth', width);
    vi.stubGlobal('innerHeight', height);
    act(() => { window.dispatchEvent(new Event('resize')); });
    await wait(250);
  };

  beforeEach(() => {
    canvases();
    made = vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((done) => done(new Blob()));
    let count = 0;
    URL.createObjectURL = () => `blob:${++count}`;
    URL.revokeObjectURL = () => undefined;
    vi.useFakeTimers();
    look();
  });

  it('is once for a slider that moves several times, when it rests (FR-155-03)', async () => {
    const { rerender, unmount } = render(scene());
    await wait(10);
    // Two pictures: without and with the panel's colour.
    expect(made).toHaveBeenCalledTimes(2);
    for (let brightness = 99; brightness > 91; brightness -= 1) {
      look({ brightness });
      rerender(scene());
      await wait(50);
    }
    expect(made).toHaveBeenCalledTimes(2);
    expect(document.documentElement.dataset.frost).toBe('');
    await wait(150);
    expect(made).toHaveBeenCalledTimes(4);
    unmount();
    expect(document.documentElement.dataset.frost).toBeUndefined();
  });

  it('is at once for a new scene (FR-155-04)', async () => {
    const { rerender } = render(scene());
    await wait(10);
    look({ scene: 'OCEAN_BREEZE' });
    rerender(scene());
    await wait(10);
    expect(made).toHaveBeenCalledTimes(4);
  });

  it('is not made again when only a phone’s address bar moves (FR-155-06)', async () => {
    vi.stubGlobal('innerWidth', 390);
    vi.stubGlobal('innerHeight', 844);
    render(scene());
    await wait(10);
    await resize(390, 764);
    await resize(390, 844);
    expect(made).toHaveBeenCalledTimes(2);
    await resize(390, 600);
    expect(made).toHaveBeenCalledTimes(4);
    await resize(420, 600);
    expect(made).toHaveBeenCalledTimes(6);
  });

  it('is made again for a change of height on a computer', async () => {
    vi.stubGlobal('innerWidth', 1440);
    vi.stubGlobal('innerHeight', 900);
    render(scene());
    await wait(10);
    await resize(1440, 820);
    expect(made).toHaveBeenCalledTimes(4);
  });
});
