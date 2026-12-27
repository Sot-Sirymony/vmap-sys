import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PRIORITY_LEVELS, priorityTones, STATUS_FAMILIES, statusTones, WORK_STATUS_FAMILIES, type Mode } from './tokens';

const MODES: Mode[] = ['light', 'dark'];

describe('V78 status colours (FR-78-10, D-78-3)', () => {
  it.each(MODES)('chips give moving, blocked, done and waiting a colour each (V123) in %s mode', (mode) => {
    const tones = statusTones[mode];
    const chipColours = new Set(STATUS_FAMILIES.map((family) => `${tones[family].bg}/${tones[family].fg}`));
    // Four states, declined and neutral.
    expect(chipColours.size).toBe(6);
    expect(tones.waiting.bg).not.toBe(tones.blocked.bg);
    expect(tones.idle.fg).toBe(tones.held.fg);
    expect(tones.open.fg).toBe(tones.idle.fg);
  });

  it.each(MODES)('chart fills stay one per work status in %s mode, so every slice can be told apart', (mode) => {
    const fills = new Set(WORK_STATUS_FAMILIES.map((family) => statusTones[mode][family].fill));
    expect(fills.size).toBe(WORK_STATUS_FAMILIES.length);
  });
});

describe('V123 priority chips (FR-123-07)', () => {
  it('carries the priority colours in StateChip.css exactly as tokens.ts defines them', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/components/common/StateChip.css'), 'utf8');
    const [light, dark] = [css.split(':root {')[1], css.split(':root[data-theme="dark"] {')[1]].map((part) => part.slice(0, part.indexOf('}')));
    for (const [mode, block] of [['light', light], ['dark', dark]] as const) {
      for (const level of PRIORITY_LEVELS) {
        expect(block).toContain(`--pr-${level}-bg: ${priorityTones[mode][level].bg};`);
        expect(block).toContain(`--pr-${level}-fg: ${priorityTones[mode][level].fg};`);
      }
    }
  });

  const luminance = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((at) => {
      const value = Number.parseInt(hex.slice(at, at + 2), 16) / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };

  it.each(MODES)('every level and state reads at 4.5:1 on its own background in %s mode', (mode) => {
    const pairs = [...PRIORITY_LEVELS.map((level) => priorityTones[mode][level]), ...STATUS_FAMILIES.map((family) => statusTones[mode][family])];
    for (const { bg, fg } of pairs) {
      const [light, dark] = [luminance(bg), luminance(fg)].sort((a, b) => b - a);
      expect((light + 0.05) / (dark + 0.05), `${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5);
    }
  });
});
