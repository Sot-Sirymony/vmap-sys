import type { PlanStage, PlanStatusStage } from '../../types/vision';
import { stateOf } from './checklistText';

/** The page each row was done on before V35; still linked as "or open the … page" (D-35-4). */
export function stagePath(key: string, dreamId: number) {
  switch (key) {
    case 'STRENGTHS':
      return `/strengths?dreamId=${dreamId}`;
    case 'INNER':
      return '/assessment';
    case 'DATES':
      return '/steps';
    case 'RESOURCES':
      return '/obstacles?create=obstacle';
    case 'PEOPLE':
      return '/partners?create=partner';
    default:
      return `/dreams/${dreamId}`;
  }
}

/** The name of that page, for the "or open the … page" link. */
export const OLD_PAGE: Record<string, string> = {
  STATEMENT: 'Vision Map', INNER: 'Assessment', GOALS: 'Vision Map', STEPS: 'Vision Map', DATES: 'Steps',
  RESOURCES: 'Obstacles', PEOPLE: 'Partners',
};

/** V35 (D-35-4) with the BRD 53 stage names (DEP-01): the Build my plan stage for each row. */
const BUILDER_STAGE: Record<string, PlanStage> = {
  STATEMENT: 'DREAM', INNER: 'INNER', GOALS: 'GOALS', STEPS: 'STEPS', DATES: 'WHEN', RESOURCES: 'STEPS', PEOPLE: 'STEPS',
};

/** FR-54-07: Fix in Build my plan opens the stage and, where there is one, the goal. */
export function builderPath(key: string, dreamId: number, goalId?: number | null): string | null {
  const stage = BUILDER_STAGE[key];
  if (!stage) return null;
  return `/dreams/${dreamId}/build?stage=${stage}${goalId ? `&goalId=${goalId}` : ''}`;
}

/** FR-54-05: See them on a done row opens what is there (the vision map folded to that level). */
export function seePath(key: string, dreamId: number): string {
  switch (key) {
    case 'GOALS':
      return `/dreams/${dreamId}?fold=goalsOnly`;
    case 'STEPS':
    case 'DATES':
      return `/dreams/${dreamId}?fold=downToSteps`;
    case 'STRENGTHS':
      return `/strengths?dreamId=${dreamId}`;
    case 'INNER':
      return '/assessment';
    case 'RESOURCES':
      return '/obstacles';
    case 'PEOPLE':
      return '/partners';
    default:
      return `/dreams/${dreamId}`;
  }
}

const TODO_LABEL: Record<string, string> = {
  STATEMENT: 'Write it',
  GOALS: 'Add goals',
  STEPS: 'Add steps',
  DATES: 'Fix dates',
  STRENGTHS: 'Open strengths',
  INNER: 'Take the 2-minute check',
  RESOURCES: 'Record what is missing',
  PEOPLE: 'Link a partner',
};

const DONE_LABEL: Record<string, string> = { STATEMENT: 'See it', STRENGTHS: 'Open strengths', INNER: 'Open' };

/** FR-54-08: the row's one action, its label and where it goes. */
export function rowAction(stage: PlanStatusStage, dreamId: number): { label: string; path: string; builder: boolean } {
  if (stateOf(stage) !== 'TODO') {
    return { label: DONE_LABEL[stage.key] ?? 'See them', path: seePath(stage.key, dreamId), builder: false };
  }
  const label = TODO_LABEL[stage.key] ?? 'Open';
  if (stage.key === 'STRENGTHS' || stage.key === 'RESOURCES' || stage.key === 'PEOPLE') {
    return { label, path: stagePath(stage.key, dreamId), builder: false };
  }
  const goalId = stage.key === 'STEPS' || stage.key === 'DATES' ? stage.missing?.[0]?.goalId : null;
  return { label, path: builderPath(stage.key, dreamId, goalId) ?? stagePath(stage.key, dreamId), builder: true };
}
