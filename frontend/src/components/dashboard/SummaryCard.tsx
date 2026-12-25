import type { ReactNode } from 'react';
import { Link } from 'react-router';
import Box from '@mui/material/Box';
import Skeleton from '@mui/material/Skeleton';
import { ArrowDown, ArrowUp, CircleCheck, Rocket } from 'lucide-react';
import { ICON_SIZE } from '../../design/sizes';
import { tr } from '../../i18n/translate';
import { formatDelta, formatNumber } from '../../utils/format';
import { ConfettiBurst } from './Celebration';
import { mainRules } from './planSignals';
import { cardSurface, srOnly, tabular } from './surface';
import { WhatIsThis } from './WhatIsThis';

export type SummaryFigure = {
  key: string;
  /** The label seen on a phone, e.g. "Late". */
  short: string;
  /** The whole label, e.g. "Overdue Tasks": seen on a tablet, and always what a screen reader says. */
  full: string;
  value: number;
  /** The figures a zero is good news for: a check and "None" (DA-FR-05). */
  calmWhenZero?: boolean;
  /** One quiet line about it, e.g. "7 completed this month". */
  caption?: string;
  to: string;
};

/** What the Summary card (below 900 px) and the ring and number cards (from 900 px) both show. */
export type PlanSummary = {
  loading: boolean;
  /** 0–100. */
  progress: number;
  /** The change over the 12-week trend, in points. */
  delta: number | null;
  /** "3 areas · 4 dreams · …". */
  counts: string;
  /** The moonshot line, only when there are moonshots. */
  moonshots?: string;
  figures: SummaryFigure[];
  /** Increments to play the goal-completed burst (DA-FR-14). */
  celebration: number;
  /** V102 (FR-102-16): the current dream, with the overall progress. */
  dream?: ReactNode;
};

/** "+3 pts over 12 weeks". */
export function TrendDelta({ delta }: Readonly<{ delta: number | null }>) {
  if (delta === null) return null;
  const DeltaIcon = delta < 0 ? ArrowDown : ArrowUp;
  return (
    <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, fontSize: 'var(--font-meta)', fontWeight: 600, color: delta < 0 ? 'var(--st-declined-fg)' : 'var(--st-done-fg)' }}>
      <DeltaIcon size={ICON_SIZE.inline} strokeWidth={2} aria-hidden="true" />
      {formatDelta(delta)}
      <Box component="span" sx={{ fontWeight: 400, color: 'var(--text-secondary)' }}>{tr('over 12 weeks')}</Box>
    </Box>
  );
}

export function MoonshotLine({ text }: Readonly<{ text?: string }>) {
  if (!text) return null;
  return (
    <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, fontSize: 'var(--font-caption)', fontWeight: 600, color: 'var(--moonshot-fg)' }}>
      <Rocket size={ICON_SIZE.inline} aria-hidden="true" />
      {text}
    </Box>
  );
}

/** What a screen reader says for one figure. "Late" stays in the name, so saying what is seen also works. */
function spokenName(figure: SummaryFigure): string {
  const value = figure.calmWhenZero && figure.value === 0 ? tr('None') : formatNumber(figure.value);
  return figure.full.toLowerCase().includes(figure.short.toLowerCase())
    ? `${figure.full}, ${value}`
    : `${figure.full}, ${value} (${figure.short})`;
}

/**
 * V89 (FR-89-09 to FR-89-11, D-89-3 A): below 900 px the overall progress and
 * the three task pressure figures are one card: a bar, the plan's counts, and
 * Due, Overdue and Blocked in one row, each a link to the list it counts.
 */
export function SummaryCard({ loading, progress, delta, counts, moonshots, figures, celebration, dream, fullLabels = false }: Readonly<PlanSummary & { fullLabels?: boolean }>) {
  const percent = Math.min(100, Math.max(0, Math.round(progress)));
  if (loading) {
    return (
      <Box aria-hidden="true" sx={{ ...cardSurface, display: 'grid', gap: 1.5 }}>
        <Skeleton variant="rounded" height={20} width="45%" />
        <Skeleton variant="rounded" height={8} />
        <Skeleton variant="rounded" height={64} />
      </Box>
    );
  }
  const captions = figures.filter((figure) => figure.caption);
  return (
    <Box component="section" aria-label={tr('Summary')} sx={{ ...cardSurface, display: 'grid', gap: 1 }}>
      <Box sx={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', flexWrap: 'wrap', columnGap: 1.5 }}>
        <Box component="span" sx={{ ...tabular, fontWeight: 600 }}>{tr('{n}% overall', { n: formatNumber(percent) })}</Box>
        <TrendDelta delta={delta} />
      </Box>
      <Box role="img" aria-label={`${tr('Overall progress')}: ${formatNumber(percent)}%`} sx={{ height: 8, borderRadius: 'var(--radius-pill)', bgcolor: 'var(--surface-sunken)', overflow: 'hidden' }}>
        <Box sx={{ width: `${percent}%`, height: '100%', borderRadius: 'inherit', bgcolor: 'var(--primary)' }} />
      </Box>
      <Box component="span" sx={{ fontSize: 'var(--font-caption)', color: 'var(--text-secondary)' }}>{counts}</Box>
      <MoonshotLine text={moonshots} />
      <Box component="ul" aria-label={tr('Task pressure')} sx={{ listStyle: 'none', m: 0, p: 0, pt: 0.5, borderTop: '1px solid var(--divider)', display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
        {figures.map((figure) => (
          <Box component="li" key={figure.key} sx={{ minWidth: 0, display: 'grid' }}>
            <Box component={Link} to={figure.to} className="summary-figure"
              sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'flex-start', gap: 0.25, minHeight: 56, px: 0.5, pt: 0.5, borderRadius: 'var(--radius-md)', color: 'inherit', textDecoration: 'none', '&:hover': { bgcolor: 'var(--surface-sunken)' } }}>
              <Box component="span" sx={srOnly}>{spokenName(figure)}</Box>
              <Box component="span" aria-hidden="true" data-testid={`summary-label-${figure.key}`}
                sx={{ fontSize: 'var(--font-meta)', lineHeight: 1.4, color: 'var(--text-secondary)', whiteSpace: fullLabels ? 'normal' : 'nowrap' }}>
                {fullLabels ? figure.full : figure.short}
              </Box>
              {figure.calmWhenZero && figure.value === 0 ? (
                <Box component="span" aria-hidden="true" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, minHeight: 28, whiteSpace: 'nowrap', fontWeight: 600, color: 'var(--st-done-fg)' }}>
                  <CircleCheck size={ICON_SIZE.control} />
                  {tr('None')}
                </Box>
              ) : (
                <Box component="span" aria-hidden="true" sx={{ ...tabular, fontSize: 'var(--font-title-panel)', lineHeight: '28px', fontWeight: 700 }}>{formatNumber(figure.value)}</Box>
              )}
            </Box>
          </Box>
        ))}
      </Box>
      {captions.length > 0 && (
        <Box component="span" sx={{ fontSize: 'var(--font-caption)', color: 'var(--text-secondary)' }}>
          {captions.map((figure) => `${figure.short}: ${figure.caption}`).join(' · ')}
        </Box>
      )}
      {dream}
      <WhatIsThis rules={mainRules()} about={tr('Summary')} />
      <ConfettiBurst play={celebration} />
    </Box>
  );
}
