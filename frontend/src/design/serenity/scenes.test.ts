import { describe, expect, it } from 'vitest';
import { SERENITY_SCENES } from '../../types/serenity';
import { DAYLIGHTS, LIGHTS, mix } from './light';
import { drawScene, FOCUS, sceneGradient } from './scenes';

const pictures = SERENITY_SCENES.map((scene) => ({ scene, byLight: DAYLIGHTS.map((light) => drawScene(scene, light)) }));
/** The shapes without their colours. */
const shapesOf = (svg: string) => svg.replace(/#[0-9A-Fa-f]{6}/g, '');

describe('the eight landscapes (BRD V146, FR-146-09 to FR-146-11)', () => {
  it.each(pictures)('$scene is a whole picture in every light, small enough for a phone', ({ byLight }) => {
    for (const svg of byLight) {
      const document = new DOMParser().parseFromString(svg, 'image/svg+xml');
      expect(document.querySelector('parsererror')).toBeNull();
      expect(svg).not.toMatch(/NaN|undefined|Infinity/);
      // Nothing from another site, no text, and far below the 250 KB of NFR-146-05.
      expect(svg.replace('http://www.w3.org/2000/svg', '')).not.toMatch(/https?:|<text|<image|<script/);
      expect(svg.length).toBeLessThan(120_000);
    }
  });

  it.each(pictures)('$scene changes with every light', ({ byLight }) => {
    expect(new Set(byLight).size).toBe(DAYLIGHTS.length);
  });

  it('has a place of its own in each scene, the same at every visit', () => {
    expect(new Set(pictures.map(({ byLight }) => shapesOf(byLight[2]))).size).toBe(SERENITY_SCENES.length);
    expect(drawScene('KHMER_SERENITY', 'MORNING')).toBe(drawScene('KHMER_SERENITY', 'MORNING'));
  });

  it('keeps the sun round and in view, on an upright phone too (FR-146-10)', () => {
    for (const { scene, byLight } of pictures) {
      const focus = FOCUS[scene];
      // A phone of 390 x 844 shows 416 of the 1,600 units across.
      const left = (1600 - 416) * (focus.phone / 100);
      expect(focus.sun, scene).toBeGreaterThan(left);
      expect(focus.sun, scene).toBeLessThan(left + 416);
      expect(byLight[2]).toContain(`<circle cx="${focus.sun}" cy="${LIGHTS.AFTERNOON.sunY}"`);
    }
  });

  it('has a gradient in the colours of the picture for while it loads (FR-146-14)', () => {
    const gradients = SERENITY_SCENES.flatMap((scene) => DAYLIGHTS.map((light) => sceneGradient(scene, light)));
    expect(new Set(gradients).size).toBe(gradients.length);
    for (const gradient of gradients) expect(gradient).toMatch(/^linear-gradient\(180deg, (#[0-9a-f]{6} \d+%(, )?){4}\)$/i);
  });

  it('mixes two colours', () => {
    expect(mix('#000000', '#ffffff', 0.5)).toBe('#808080');
    expect(mix('#102030', '#ffffff', 0)).toBe('#102030');
  });
});
