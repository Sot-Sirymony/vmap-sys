import { Suspense, type ComponentProps, type ReactNode } from 'react';
import Skeleton from '@mui/material/Skeleton';
import { lazyPart } from '../../common/lazyPart';
import { PartErrorBoundary } from '../../common/PartErrorBoundary';

/**
 * The Dashboard's Recharts figures, wrapped so the page can use them like
 * ordinary components while their code arrives separately. Recharts and its d3
 * packages are only fetched once a topic with a chart is open, and each figure
 * shows a placeholder of its own size, so nothing below it moves.
 *
 * The real modules are imported for their types only, which TypeScript erases.
 */
const ProgressLazy = lazyPart(() => import('../../growth/GrowthProgressChart').then((m) => ({ default: m.GrowthProgressChart })));
const RoutineLazy = lazyPart(() => import('../../growth/RoutineChart').then((m) => ({ default: m.RoutineChart })));

function Chart({ children }: Readonly<{ children: ReactNode }>) {
  return <PartErrorBoundary><Suspense fallback={<Skeleton variant="rounded" height={220} aria-hidden="true" />}>{children}</Suspense></PartErrorBoundary>;
}

export function GrowthProgressChart(props: ComponentProps<typeof import('../../growth/GrowthProgressChart').GrowthProgressChart>) {
  return <Chart><ProgressLazy {...props} /></Chart>;
}

export function RoutineChart(props: ComponentProps<typeof import('../../growth/RoutineChart').RoutineChart>) {
  return <Chart><RoutineLazy {...props} /></Chart>;
}
