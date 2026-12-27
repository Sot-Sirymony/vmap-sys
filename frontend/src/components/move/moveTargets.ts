import type { MoveKind } from '../../api/planMoveApi';
import type { Dream, Goal, VisionStep } from '../../types/vision';
import { byStepOrder } from '../../utils/taskOrder';
import { isInView } from '../../utils/visibility';

export type MoveItem = { kind: MoveKind; id: number; title: string; parentId: number };
export type MovePlan = { dreams: Dream[]; goals: Goal[]; steps: VisionStep[] };
export type MoveTarget = { id: number; title: string; hidden: boolean };
export type MoveGroup = { key: string; title: string | null; targets: MoveTarget[] };
export type MoveSection = { key: 'here' | 'other'; groups: MoveGroup[] };

type Parent = Dream | Goal | VisionStep;

/** FR-115-02: archived and completed parents are not offered. */
const takes = (record: Parent) => !record.archived && record.status !== 'COMPLETED' && record.status !== 'ARCHIVED';

export const byPlanOrder = (left: VisionStep, right: VisionStep) => left.sequenceNumber - right.sequenceNumber || left.id - right.id;

/** The dream a goal, step or task stands under when `parentId` is its parent. */
export function dreamOf(kind: MoveKind, parentId: number, { goals, steps }: Pick<MovePlan, 'goals' | 'steps'>): number | undefined {
  if (kind === 'goal') return parentId;
  const goalId = kind === 'step' ? parentId : steps.find((step) => step.id === parentId)?.goalId;
  return goals.find((goal) => goal.id === goalId)?.dreamId;
}

export function parentTitle({ kind, parentId }: MoveItem, { dreams, goals, steps }: MovePlan): string {
  const parents: Parent[] = { goal: dreams, step: goals, task: steps }[kind];
  return parents.find((parent) => parent.id === parentId)?.title ?? '';
}

/**
 * FR-115-01 to FR-115-03: where an item can go. The dream it is in comes first, then the other dreams;
 * steps are grouped by their goal, goals by their dream. `find` looks at the names of the places and of their group.
 */
export function moveSections(item: MoveItem, plan: MovePlan, find = ''): MoveSection[] {
  const query = find.trim().toLowerCase();
  const matches = (...texts: string[]) => query === '' || texts.some((text) => text.toLowerCase().includes(query));
  const target = (parent: Parent): MoveTarget => ({ id: parent.id, title: parent.title, hidden: !isInView(parent) });
  const here = dreamOf(item.kind, item.parentId, plan);
  const dreams = plan.dreams.filter(takes);
  const inDream = (dream: Dream) => plan.goals.filter((goal) => goal.dreamId === dream.id && takes(goal)).sort(byStepOrder);

  function groupsOf(dream: Dream): MoveGroup[] {
    const goals = inDream(dream);
    if (item.kind === 'step') {
      const title = dream.id === here ? null : dream.title;
      return [{ key: `d${dream.id}`, title, targets: goals.filter((goal) => goal.id !== item.parentId && matches(goal.title, title ?? '')).map(target) }];
    }
    return goals.map((goal) => {
      const title = dream.id === here ? goal.title : `${dream.title} › ${goal.title}`;
      const steps = plan.steps.filter((step) => step.goalId === goal.id && step.id !== item.parentId && takes(step) && matches(step.title, title));
      return { key: `g${goal.id}`, title, targets: steps.sort(byPlanOrder).map(target) };
    });
  }

  const others = dreams.filter((dream) => dream.id !== here);
  const sections: MoveSection[] = item.kind === 'goal'
    ? [{ key: 'other', groups: [{ key: 'dreams', title: null, targets: others.filter((dream) => matches(dream.title)).map(target) }] }]
    : [
      { key: 'here', groups: dreams.filter((dream) => dream.id === here).flatMap(groupsOf) },
      { key: 'other', groups: others.flatMap(groupsOf) },
    ];
  return sections.map((section) => ({ ...section, groups: section.groups.filter((group) => group.targets.length > 0) }))
    .filter((section) => section.groups.length > 0);
}
