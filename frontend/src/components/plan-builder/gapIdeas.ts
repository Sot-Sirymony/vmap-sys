import { suggestHelpersAndRisks } from '../../api/aiPlanApi';
import type { DraftGap, DraftGoal, PlanAsk } from '../../types/vision';
import { obstacleTypeLabels } from '../../utils/enumLabels';
import { ideasFromAnswer } from './draftModel';

/** FR-76-09, FR-76-25: helper ideas for one gap of a step or a task. The gap goes along as what is missing. */
export async function suggestForGap({ token, dreamId, language, goal, title, gap, ask }: {
  token: string; dreamId: number; language: string; goal: DraftGoal; title: string; gap: DraftGap; ask: PlanAsk;
}) {
  const missing = `${gap.kind ? obstacleTypeLabels[gap.kind] : ''}: ${gap.note.trim()}`;
  const answer = await suggestHelpersAndRisks(token, dreamId, language, {
    items: [{ key: goal.key, kind: 'GOAL', title: goal.title }, { key: gap.key, kind: 'STEP', title, goalKey: goal.key, resources: missing }],
    useFears: false, ask,
  });
  return { ideas: ideasFromAnswer(answer), requestId: answer.requestId };
}
