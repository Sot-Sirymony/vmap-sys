import { describe, expect, it } from 'vitest';
import { badgeHue, STATUS_FAMILIES, statusTones, WORK_STATUS_FAMILIES, type Mode } from './tokens';

const MODES: Mode[] = ['light', 'dark'];

describe('V78 status colours (FR-78-10, D-78-3)', () => {
  it.each(MODES)('chips use three states plus neutral and the primary blue in %s mode', (mode) => {
    const tones = statusTones[mode];
    const chipColours = new Set(STATUS_FAMILIES.map((family) => `${tones[family].bg}/${tones[family].fg}`));
    expect(chipColours.size).toBe(5);
    expect(tones.waiting.bg).toBe(tones.blocked.bg);
    expect(tones.idle.fg).toBe(tones.held.fg);
    expect(tones.open.fg).toBe(tones.idle.fg);
  });

  it.each(MODES)('badges are tinted from five hues in %s mode', (mode) => {
    const hues = new Set(STATUS_FAMILIES.map((family) => badgeHue(family, mode)));
    expect(hues.size).toBe(5);
    expect(badgeHue('waiting', mode)).toBe(badgeHue('blocked', mode));
  });

  it.each(MODES)('chart fills stay one per work status in %s mode, so every slice can be told apart', (mode) => {
    const fills = new Set(WORK_STATUS_FAMILIES.map((family) => statusTones[mode][family].fill));
    expect(fills.size).toBe(WORK_STATUS_FAMILIES.length);
  });
});
