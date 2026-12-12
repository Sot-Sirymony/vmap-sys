import { getDreamArchiveImpact } from '../../../api/dreamApi';
import { getGoalArchiveImpact } from '../../../api/goalApi';
import { getStepArchiveImpact } from '../../../api/stepApi';
import { tr } from '../../../i18n/translate';

/** What archiving a dream, goal or step takes with it, asked before archiving (BR-12). */
export async function archiveMessage(token: string, kind: 'dream' | 'goal' | 'step', record: { id: number; title: string }): Promise<string> {
  try {
    if (kind === 'dream') {
      const impact = await getDreamArchiveImpact(token, record.id);
      return tr('Archiving "{title}" also archives {goals} goal(s), {steps} step(s), and {tasks} task(s). Everything can be restored later with "Show archived".',
        { title: record.title, goals: impact.goals, steps: impact.steps, tasks: impact.tasks });
    }
    if (kind === 'goal') {
      const impact = await getGoalArchiveImpact(token, record.id);
      return tr('Archiving "{title}" also archives {steps} step(s) and {tasks} task(s). Everything can be restored later with "Show archived".',
        { title: record.title, steps: impact.steps, tasks: impact.tasks });
    }
    const impact = await getStepArchiveImpact(token, record.id);
    return tr('Archiving "{title}" also archives {tasks} task(s). Everything can be restored later with "Show archived".',
      { title: record.title, tasks: impact.tasks });
  } catch {
    return tr('Archive this {kind}?', { kind: tr(kind) });
  }
}
