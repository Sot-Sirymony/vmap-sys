import { Ban, Check, Clock, type LucideIcon } from 'lucide-react';
import { DreamsIcon, GoalsIcon, StepsIcon, TasksIcon } from '../../common/concept-icons';
import { ICON_SIZE } from '../../../design/sizes';
import type { TimelineKind, TimelineRow } from '../../../utils/timeline';

/** FR-124-16: what the colour of a bar says. */
export type BarTone = TimelineKind | 'done' | 'blocked' | 'waiting';

/** The first that fits: Completed, Blocked, Waiting, else the level. 100% alone keeps the level. */
export function barTone(row: Pick<TimelineRow, 'kind' | 'status' | 'blocked'>): BarTone {
  if (row.status === 'COMPLETED') return 'done';
  if (row.blocked || row.status === 'BLOCKED') return 'blocked';
  if (row.status === 'WAITING') return 'waiting';
  return row.kind;
}

/** A state is never told by its colour only. */
export const TONE_ICON: Partial<Record<BarTone, LucideIcon>> = { done: Check, blocked: Ban, waiting: Clock };

const LEVEL_ICON: Record<TimelineKind, LucideIcon> = { dream: DreamsIcon, goal: GoalsIcon, step: StepsIcon, task: TasksIcon };

/** FR-124-14: the icon of a level, in the level's colour. */
export function LevelIcon({ kind }: Readonly<{ kind: TimelineKind }>) {
  const Icon = LEVEL_ICON[kind];
  return <span className={`vm-level vm-level--${kind}`} aria-hidden="true"><Icon size={ICON_SIZE.control} /></span>;
}
