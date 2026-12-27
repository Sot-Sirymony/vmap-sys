import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SummaryStrip } from './SummaryStrip';

const ROSE = 'var(--level-blocked-edge)';
const chip = (label: string) => screen.getByText(label).closest('.MuiChip-root') as HTMLElement;
/** The rules MUI wrote for the chip's own class. */
const rulesOf = (element: HTMLElement) => {
  const own = [...element.classList].filter((name) => name.startsWith('css-')).map((name) => `.${name}`);
  return [...document.styleSheets].flatMap((sheet) => [...sheet.cssRules]).map((rule) => rule.cssText)
    .filter((text) => own.some((name) => text.startsWith(name))).join('\n');
};

describe('SummaryStrip', () => {
  it('shows the blocked count in the rose of the Blocked label, not the amber of a warning', () => {
    render(<SummaryStrip chips={[
      { key: 'total', label: 'goals', count: 5 },
      { key: 'blocked', label: 'blocked', count: 2, tone: 'blocked' },
      { key: 'open', label: 'open', count: 1, tone: 'warning' },
    ]} />);
    expect(rulesOf(chip('2 blocked'))).toContain(ROSE);
    expect(rulesOf(chip('1 open'))).not.toContain(ROSE);
  });

  it('fills the blocked count with the same rose while its filter is on', () => {
    render(<SummaryStrip chips={[
      { key: 'total', label: 'goals', count: 5 },
      { key: 'blocked', label: 'blocked', count: 0, tone: 'blocked', active: true, onClick: () => undefined },
    ]} />);
    expect(rulesOf(chip('0 blocked'))).toContain(`background-color: ${ROSE}`);
  });
});
