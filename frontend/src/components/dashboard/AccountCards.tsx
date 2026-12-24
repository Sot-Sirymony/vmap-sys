import Box from '@mui/material/Box';
import { tr } from '../../i18n/translate';
import type { DashboardSummary } from '../../types/vision';
import { formatNumber } from '../../utils/format';
import { EnergyBudgetCard } from './EnergyBudgetCard';
import { GratitudeCard } from './GratitudeCard';
import { MobileCollapse } from './MobileCollapse';
import { ProgressMetricsCard } from './ProgressMetricsCard';
import { ReminderSummaryLine } from './ReminderSummaryLine';
import { StreamlineCard } from './StreamlineCard';

type AccountCardsProps = { token: string | null; summary: DashboardSummary | null; onChanged: () => void };

/**
 * The last cards of the Insights zone. V89 (FR-89-13, D-89-4 A): on a phone
 * each folds behind its name and its one-line answer; from 600 px they are
 * open as before. The reminders are one line at every width (D-89-1 A).
 */
export function AccountCards({ token, summary, onChanged }: Readonly<AccountCardsProps>) {
  const energy = summary?.energyBudget ?? { charge: 0, neutral: 0, drain: 0 };
  const openReviews = summary?.streamline?.openReviews ?? 0;
  return (
    <>
      <MobileCollapse name="energy" label={tr('Energy')}
        summary={summary ? tr('{charge} charge · {neutral} neutral · {drain} drain', { charge: formatNumber(energy.charge), neutral: formatNumber(energy.neutral), drain: formatNumber(energy.drain) }) : undefined}>
        <EnergyBudgetCard budget={summary?.energyBudget} />
      </MobileCollapse>
      <MobileCollapse name="gratitude" label={tr('Gratitude')}
        summary={summary ? tr('{n} logged this week', { n: formatNumber(summary.gratitude?.countThisWeek ?? 0) }) : undefined}>
        <GratitudeCard token={token} gratitude={summary?.gratitude} onChanged={onChanged} />
      </MobileCollapse>
      <ProgressMetricsCard token={token} />
      {summary?.streamline && (
        <MobileCollapse name="streamline" label={tr('Streamline')}
          summary={openReviews === 1 ? tr('1 open review') : tr('{n} open reviews', { n: formatNumber(openReviews) })}>
          <StreamlineCard token={token} streamline={summary.streamline} />
        </MobileCollapse>
      )}
      <Box sx={{ gridColumn: '1 / -1' }}><ReminderSummaryLine token={token} /></Box>
    </>
  );
}
