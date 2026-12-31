import { describe, expect, it } from 'vitest';
import { serenityNeutrals } from '../design/tokens';
import { DEFAULT_SERENITY } from '../types/serenity';
import { adjust, BLACK, contrast, extremesOf, glassFor, neededOpacity, over, toRgb, UNKNOWN, WHITE, type Extremes } from './serenitySurfaces';

const { textPrimary, textSecondary, surface } = serenityNeutrals.light;
const TEXTS = [toRgb(textPrimary), toRgb(textSecondary)];
const SURFACE = toRgb(surface);
const everywhere = (extremes: Extremes) => ({ sidebar: extremes, nav: extremes, page: extremes });
const SKY: Extremes = { dark: [150, 190, 220], light: [240, 248, 255] };

describe('how solid the panels are (BRD V146, FR-146-15, FR-146-16)', () => {
  it('has the opacity of the specification at the default sliders over a light scene', () => {
    const glass = glassFor(DEFAULT_SERENITY, SURFACE, TEXTS, everywhere(SKY));
    expect(glass).toEqual({ opacity: { sidebar: 60, nav: 55, card: 65, task: 78, panel: 65, input: 75 }, floating: 85, strengthened: false });
  });

  it('moves every panel one point for each point of the slider, and the sidebar with its own', () => {
    const clear = glassFor({ glassTransparency: 55, sidebarTransparency: 40 }, SURFACE, TEXTS, everywhere({ dark: WHITE, light: WHITE }));
    expect(clear.opacity).toEqual({ sidebar: 60, nav: 45, card: 55, task: 68, panel: 55, input: 65 });
    const solid = glassFor({ glassTransparency: 0, sidebarTransparency: 0 }, SURFACE, TEXTS, everywhere(SKY));
    expect(solid.opacity).toEqual({ sidebar: 100, nav: 100, card: 100, task: 100, panel: 100, input: 100 });
    // Windows and menus never go under the specification.
    expect(clear.floating).toBe(85);
    expect(solid.floating).toBe(100);
  });

  it('makes a panel more solid where the scene would hide the text, and says so', () => {
    const night = { dark: toRgb('#0F1B3D'), light: toRgb('#4C5E96') };
    const glass = glassFor({ glassTransparency: 65, sidebarTransparency: 65 }, SURFACE, TEXTS, { sidebar: SKY, nav: SKY, page: night });
    expect(glass.strengthened).toBe(true);
    expect(glass.opacity.card).toBeGreaterThan(65);
    for (const text of TEXTS) expect(contrast(text, over(SURFACE, night.dark, glass.opacity.card))).toBeGreaterThanOrEqual(4.5);
    expect(glass.opacity.sidebar).toBeLessThan(glass.opacity.card);
  });

  it.each(['light', 'dark'] as const)('is readable over anything when nothing is known about the picture: %s', (mode) => {
    const neutrals = serenityNeutrals[mode];
    const [ground, text] = [toRgb(neutrals.surface), toRgb(neutrals.textSecondary)];
    const opacity = neededOpacity(ground, [text], UNKNOWN);
    for (const behind of [BLACK, WHITE]) expect(contrast(text, over(ground, behind, opacity))).toBeGreaterThanOrEqual(4.5);
    expect(opacity).toBeLessThan(100);
  });

  it('changes colours as the background sliders do', () => {
    expect(adjust([100, 150, 200], 100, 100).map(Math.round)).toEqual([100, 150, 200]);
    expect(adjust([200, 200, 200], 120, 100).map(Math.round)).toEqual([240, 240, 240]);
    const grey = adjust([10, 120, 230], 100, 0);
    expect(new Set(grey.map(Math.round)).size).toBe(1);
  });

  it('finds the darkest and lightest place in one part only, softened as a blur does', () => {
    const pixels = new Uint8ClampedArray(6 * 3 * 4).fill(128);
    pixels.set([0, 0, 0, 255], (1 * 6 + 1) * 4);
    pixels.set([255, 255, 255, 255], (1 * 6 + 5) * 4);
    const left = { left: 0, top: 0, right: 3, bottom: 3 };
    expect(extremesOf(pixels, 6, 3, left, false)).toEqual({ dark: [0, 0, 0], light: [128, 128, 128] });
    expect(extremesOf(pixels, 6, 3, left, true).dark).toEqual([96, 96, 96]);
    expect(extremesOf(pixels, 6, 3, { left: 0, top: 0, right: 6, bottom: 3 }, false).light).toEqual([255, 255, 255]);
  });
});
