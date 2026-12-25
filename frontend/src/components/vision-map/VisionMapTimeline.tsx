import { useMemo } from 'react';
import { isInView } from '../../utils/visibility';
import type { DateChange } from '../../hooks/useTimelineReschedule';
import { useStoredState } from '../../hooks/useStoredState';
import { useI18n } from '../../i18n/I18nContext';
import type { Dream, Goal, TaskItem, VisionArea, VisionStep } from '../../types/vision';
import {
  buildDreamTimeline, buildPlanTimeline, defaultExpanded, withoutHidden, type TimelineKind, type TimelineMarker, type TimelineMarkerType, type TimelineRow,
} from '../../utils/timeline';
import type { QuickFilter } from './tree/treeModel';
import { TimelineView, type TimelineViewProps } from './timeline/TimelineView';
import type { TimelineZoom } from './timeline/timelineScale';

export { TimelineView, type TimelineTarget } from './timeline/TimelineView';
export type { TimelineZoom } from './timeline/timelineScale';

/** FR-49-13: what a dream's Timeline remembers in this browser. */
type StoredView = { zoom: TimelineZoom; quick: QuickFilter[]; table: boolean; expanded: string[] | null; hidden: TimelineMarkerType[] };

type VisionMapTimelineProps = {
  /** V102.1: false leaves out what is hidden. */
  showHidden?: boolean;
  dream: Dream;
  goals: Goal[];
  steps: VisionStep[];
  tasks: TaskItem[];
  markers?: TimelineMarker[];
  priorityFilter?: string;
  statusFilter?: string;
  onOpen: (kind: TimelineKind, id: number) => void;
  onReschedule?: (change: DateChange) => Promise<void>;
  onQuickAdd?: (target: TimelineRow) => void;
  onArchive?: (target: TimelineRow) => void;
  onRestore?: (target: TimelineRow) => void;
  today?: number;
};

/**
 * TL-FR-01: one dream's goals, steps and tasks. V49 (FR-49-13): its zoom,
 * quick filters, Calendar / Table, open rows and marks are kept per dream in
 * this browser; it opens on This month the first time (Q-49-6).
 */
export function VisionMapTimeline({
  dream, goals, steps, tasks, markers, priorityFilter, statusFilter, onOpen, onReschedule, onQuickAdd, onArchive, onRestore, today, showHidden = true,
}: VisionMapTimelineProps) {
  const { t } = useI18n();
  const timeline = useMemo(() => {
    const built = buildDreamTimeline(dream, goals, steps, tasks, today);
    // A hidden dream opened by its address shows its plan (FR-102.1-19).
    return showHidden || !isInView(dream) ? built : withoutHidden(built, [dream], goals, steps, tasks);
  }, [dream, goals, steps, tasks, today, showHidden]);
  const initial = useMemo(() => defaultExpanded(timeline.rows), [timeline.rows]);
  const [view, setView] = useStoredState<StoredView>(`vision-map:timeline-view:${dream.id}`,
    { zoom: 'thisMonth', quick: [], table: false, expanded: null, hidden: [] });
  const expanded = useMemo(() => (view.expanded ? new Set(view.expanded) : initial), [view.expanded, initial]);
  const change = (patch: Partial<StoredView>) => setView({ ...view, ...patch });
  return (
    <TimelineView
      timeline={timeline}
      label={t('Timeline of {title}', { title: dream.title })}
      priorityFilter={priorityFilter}
      statusFilter={statusFilter}
      initialExpanded={initial}
      expanded={expanded}
      onExpandedChange={(next) => change({ expanded: [...next] })}
      zoom={view.zoom}
      onZoomChange={(zoom) => change({ zoom })}
      quick={view.quick}
      onQuickChange={(quick) => change({ quick })}
      asTable={view.table}
      onAsTableChange={(table) => change({ table })}
      hiddenMarkers={view.hidden}
      onHiddenMarkersChange={(hidden) => change({ hidden })}
      markers={markers}
      onOpen={(target) => onOpen(target.kind, target.id)}
      onReschedule={onReschedule}
      onQuickAdd={onQuickAdd}
      onArchive={onArchive}
      onRestore={onRestore}
      today={today}
    />
  );
}

type PlanTimelineProps = Omit<TimelineViewProps, 'timeline' | 'label' | 'initialExpanded'> & {
  areas: VisionArea[];
  dreams: Dream[];
  goals: Goal[];
  steps: VisionStep[];
  tasks: TaskItem[];
  /** Rows to open with when `expanded` is not controlled; every dream folded by default. */
  initialExpanded?: Set<string>;
  showHidden?: boolean;
};

/** TL-FR-02 and TL-FR-32: every dream on one timeline, grouped by vision area. */
export function PlanTimeline({ areas, dreams, goals, steps, tasks, initialExpanded, today, showHidden = true, ...view }: PlanTimelineProps) {
  const { t } = useI18n();
  const timeline = useMemo(() => {
    const built = buildPlanTimeline(areas, dreams, goals, steps, tasks, today, t('Unassigned'));
    return showHidden ? built : withoutHidden(built, dreams, goals, steps, tasks);
  }, [areas, dreams, goals, steps, tasks, today, t, showHidden]);
  return (
    <TimelineView
      {...view}
      timeline={timeline}
      label={t('Timeline of all dreams')}
      initialExpanded={initialExpanded ?? new Set()}
      today={today}
    />
  );
}
