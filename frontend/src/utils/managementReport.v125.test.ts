import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { HEALTH_LEVELS, healthTones, type Mode } from '../design/tokens';
import type { ReportFilter } from '../api/reportApi';
import type { SavedReport } from '../types/vision';
import { dueSoonUntil, reportDate } from './managementReport';
import { reportInProgress } from './prepareReport';

const zone = process.env.TZ;

describe('V125 due date (FR-125-35, AC-125-04)', () => {
  afterEach(() => {
    if (zone === undefined) delete process.env.TZ; else process.env.TZ = zone;
  });

  it.each(['Asia/Phnom_Penh', 'UTC', 'America/New_York'])('is 14 days after the report date in %s', (name) => {
    process.env.TZ = name;
    expect(reportDate(dueSoonUntil('2026-12-26'))).toBe('Jan 9, 2027');
    // Over a change to summer time and back, and over a leap day.
    expect(dueSoonUntil('2026-03-01')).toBe('2026-03-15');
    expect(dueSoonUntil('2026-10-25')).toBe('2026-11-08');
    expect(dueSoonUntil('2028-02-20')).toBe('2028-03-05');
  });
});

describe('V125 health colours (FR-125-36, NFR-125-02)', () => {
  const css = readFileSync(resolve(process.cwd(), 'src/components/report/health.css'), 'utf8');
  const block = (selector: string) => {
    const from = css.indexOf(`${selector} {`);
    return css.slice(from, css.indexOf('}', from));
  };
  const luminance = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((at) => {
      const value = Number.parseInt(hex.slice(at, at + 2), 16) / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrast = (one: string, two: string) => {
    const [light, dark] = [luminance(one), luminance(two)].sort((a, b) => b - a);
    return (light + 0.05) / (dark + 0.05);
  };

  it.each([['light', ':root', '#FFFFFF'], ['dark', ':root[data-theme="dark"]', '#171A1F']] as [Mode, string, string][])(
    'are the token values, readable and all different in %s mode', (mode, selector, surface) => {
      for (const level of HEALTH_LEVELS) {
        const tone = healthTones[mode][level];
        expect(block(selector)).toContain(`--health-${level}: ${tone.fill};`);
        expect(block(selector)).toContain(`--health-${level}-bg: ${tone.bg};`);
        expect(block(selector)).toContain(`--health-${level}-fg: ${tone.fg};`);
        expect(contrast(tone.fg, tone.bg), level).toBeGreaterThanOrEqual(4.5);
        expect(contrast(tone.fill, surface), level).toBeGreaterThanOrEqual(3);
      }
      expect(new Set(HEALTH_LEVELS.map((level) => healthTones[mode][level].fg)).size).toBe(HEALTH_LEVELS.length);
      expect(new Set(HEALTH_LEVELS.map((level) => healthTones[mode][level].fill)).size).toBe(HEALTH_LEVELS.length);
    });

  it('has its own values in High contrast', () => {
    expect(block(':root[data-contrast="high"]')).toContain('--health-risk-fg:');
    expect(block(':root[data-theme="dark"][data-contrast="high"]')).toContain('--health-risk-fg:');
  });
});

describe('reportInProgress (FR-125-29)', () => {
  const draft = {
    id: 1, status: 'DRAFT', archived: false, scopeKind: 'DREAM', dreamId: 7, areaId: null, periodKind: 'CUSTOM', periodFrom: '2026-11-01',
    periodTo: '2026-11-30', filters: { priorities: ['HIGH', 'LOW'], owner: 'Ana', healths: ['RED'], includeCompleted: false }, createdAt: '2026-12-01T09:00:00',
  } as unknown as SavedReport;
  const filter: ReportFilter = {
    dreamId: 7, period: 'CUSTOM', from: '2026-11-01', to: '2026-11-30', priorities: ['LOW', 'HIGH'], owner: 'Ana', healths: ['RED'], includeCompleted: false,
  };

  it('finds the newest with the same scope, period and filters, whatever it is compared with', () => {
    const newer = { ...draft, id: 2, createdAt: '2026-12-05T09:00:00' };
    expect(reportInProgress([draft, newer], { ...filter, compareTo: 4 })?.id).toBe(2);
  });

  it.each<[string, Partial<ReportFilter>]>([
    ['scope', { dreamId: 8 }], ['no scope', { dreamId: undefined }], ['area', { dreamId: undefined, areaId: 7 }], ['period', { period: 'THIS_WEEK' }],
    ['dates', { to: '2026-11-29' }], ['priorities', { priorities: ['HIGH'] }], ['owner', { owner: undefined }], ['health', { healths: [] }],
    ['completed goals', { includeCompleted: undefined }],
  ])('not with another %s', (_name, change) => {
    expect(reportInProgress([draft], { ...filter, ...change })).toBeNull();
  });

  it('never a final or an archived one', () => {
    expect(reportInProgress([{ ...draft, status: 'FINAL' }, { ...draft, archived: true }], filter)).toBeNull();
  });
});
