import { describe, expect, it } from 'vitest';
import { translate } from '../../i18n/translate';
import { measureText } from './GrowthDashboardPanel';

const t = (text: string, values?: Record<string, string | number>) => translate('en', text, values);

describe('measureText (FR-78-04)', () => {
  it('writes a figure and its target in words, not as a fraction', () => {
    expect(measureText({ key: 'partnersAgreed', value: 2, target: 1 }, t)).toBe('2, target 1');
  });

  it('says a figure is not measured yet instead of showing a dash', () => {
    expect(measureText({ key: 'taskDiligencePercent', value: null, target: 80 }, t)).toBe('Not measured yet, target 80');
    expect(measureText({ key: 'streak', value: null }, t)).toBe('Not measured yet');
  });

  it('shows a figure with no target on its own', () => {
    expect(measureText({ key: 'streak', value: 4 }, t)).toBe('4');
  });
});
