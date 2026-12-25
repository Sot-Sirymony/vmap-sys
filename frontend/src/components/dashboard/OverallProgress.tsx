import Box from '@mui/material/Box';
import Skeleton from '@mui/material/Skeleton';
import { surface } from '../../design/surface';
import { tr } from '../../i18n/translate';
import { ConfettiBurst } from './Celebration';
import { KpiCard } from './KpiCard';
import { mainRules } from './planSignals';
import { ProgressRing } from './ProgressRing';
import { cardSurface } from './surface';
import { MoonshotLine, TrendDelta, type PlanSummary } from './SummaryCard';
import { WhatIsThis } from './WhatIsThis';

/** The hero keeps the card's radius and padding, and takes the floating material. */
const heroSurface = {
  ...surface('floating', { over: 'canvas' }),
  borderRadius: 'var(--style-radius-card)',
  boxShadow: 'var(--style-highlight), var(--style-shadow-rest)',
};

/** From 900 px: how far the plan is, and the current dream (V102, FR-102-16). */
export function OverallProgress({ loading, progress, delta, counts, moonshots, celebration, dream }: Readonly<PlanSummary>) {
  // BRD 26 §4: the Today hero is the one glass card on the page (floating over
  // the plain canvas, so the 0.74 floor applies). Solid in the other styles,
  // and below 600px (the .glass-hero rule in global.css).
  return (
    <Box component="section" className="glass-hero" aria-label={tr('Overall progress')} sx={{ ...cardSurface, ...heroSurface }}>
      <Box component="h3" sx={{ m: 0, mb: 2, fontSize: 'var(--font-body)', lineHeight: 1.5, fontWeight: 600 }}>{tr('Overall progress')}</Box>
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 1.5 }}>
        {loading && <Skeleton variant="circular" width={120} height={120} aria-hidden="true" />}
        {!loading && <ProgressRing value={progress} label={tr('Overall progress')} size={120} />}
        <Box sx={{ display: 'grid', gap: 0.5, justifyItems: 'center' }}>
          <TrendDelta delta={delta} />
          <Box component="span" sx={{ fontSize: 'var(--font-caption)', color: 'var(--text-secondary)', maxWidth: '32ch' }}>
            {counts}
          </Box>
          <MoonshotLine text={moonshots} />
        </Box>
      </Box>
      {dream}
      <ConfettiBurst play={celebration} />
    </Box>
  );
}

/** From 900 px: the three numbers of tasks under Next up, each a link to the list it counts (BRD 25). */
export function TaskFigures({ loading, figures }: Readonly<PlanSummary>) {
  return (
    <>
      {loading && (
        <Box aria-hidden="true" sx={{ display: 'grid', gap: { md: 2, lg: 3 }, gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
          {[0, 1, 2].map((index) => (
            <Box key={index} sx={{ ...cardSurface, display: 'grid', gap: 1.25 }}>
              <Skeleton variant="rounded" height={12} width="50%" />
              <Skeleton variant="rounded" height={36} width="35%" />
            </Box>
          ))}
        </Box>
      )}
      <Box component="section" aria-label={tr('Task pressure')} sx={{ display: loading ? 'none' : 'grid', gap: { md: 2, lg: 3 }, gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
        {figures.map((figure) => (
          <KpiCard key={figure.key} label={figure.full} value={figure.value} clearWhenZero={figure.calmWhenZero} caption={figure.caption} to={figure.to} />
        ))}
        {!loading && <Box sx={{ gridColumn: '1 / -1' }}><WhatIsThis rules={mainRules()} about={tr('Task pressure')} /></Box>}
      </Box>
    </>
  );
}
