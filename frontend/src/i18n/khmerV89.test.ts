import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { interfaceText } from './khmerV71.test';
import { km } from './km';

/** V89 (NFR-89-05): every string of the Dashboard's phone and tablet parts, in Khmer. */
const CHANGED = [
  'components/dashboard/AccountCards.tsx',
  'components/dashboard/GratitudeCard.tsx',
  'components/dashboard/NextUpList.tsx',
  'components/dashboard/OverallProgress.tsx',
  'components/dashboard/PhoneFilters.tsx',
  'components/dashboard/ProgressMetricsCard.tsx',
  'components/dashboard/ReminderSummaryLine.tsx',
  'components/dashboard/SummaryCard.tsx',
  'components/growth/GrowthDashboardPanel.tsx',
  'components/growth/GrowthProgressChart.tsx',
  'pages/DashboardPage.tsx',
];

describe('V89 Khmer entries (NFR-89-05)', () => {
  it.each(CHANGED)('%s has a Khmer entry for every string', (file) => {
    const source = readFileSync(resolve(__dirname, '..', file), 'utf8');
    expect(interfaceText(source).filter((text) => !(text in km))).toEqual([]);
  });

  it('has the names of the lines in the Progress chart', () => {
    expect(['Task diligence %', 'Steps done %', 'Tasks done %'].filter((text) => !(text in km))).toEqual([]);
  });
});
