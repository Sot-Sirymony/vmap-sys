import '../VisionMapTree.css';
import { useMemo } from 'react';
import { Plus } from 'lucide-react';
import { ICON_SIZE } from '../../../design/sizes';
import { tr } from '../../../i18n/translate';
import type { Dream, Goal, TaskItem, VisionStep } from '../../../types/vision';
import { isInView } from '../../../utils/visibility';
import { Button } from '../../common/Button';
import { DreamsIcon } from '../../common/concept-icons';
import { TitleMenu, countsText, type DreamPicker } from '../tree/DreamCard';
import { DreamSummary } from '../tree/TreeRowParts';
import { attentionCounts, indexPlan, localIsoDate, planCounts, type QuickFilter } from '../tree/treeModel';

type Props = {
  dreams: Dream[];
  goals: Goal[];
  steps: VisionStep[];
  tasks: TaskItem[];
  picker: Pick<DreamPicker, 'options' | 'onPick'>;
  onShow: (filter: QuickFilter) => void;
  onNewDream: () => void;
};

/** What every live dream in view has, added up. A dream's progress is not: dreams are not added up elsewhere (FR-124-02). */
function addUp({ dreams, goals, steps, tasks }: Pick<Props, 'dreams' | 'goals' | 'steps' | 'tasks'>) {
  const today = localIsoDate();
  const live = dreams.filter((dream) => !dream.archived && isInView(dream));
  const sum = { goals: 0, steps: 0, tasks: 0, done: 0 };
  const attention = { late: 0, blocked: 0, week: 0, tasks: 0 };
  for (const dream of live) {
    const index = indexPlan(dream, goals.filter(isInView), steps.filter(isInView), tasks.filter(isInView));
    const counts = planCounts(index);
    const needs = attentionCounts(index, today).dream;
    for (const key of ['goals', 'steps', 'tasks', 'done'] as const) sum[key] += counts[key];
    for (const key of ['late', 'blocked', 'week', 'tasks'] as const) attention[key] += needs[key];
  }
  return { count: live.length, sum, attention };
}

/** V124 (FR-124-02): the card above the Timeline of all dreams, with the shape of the dream card. */
export function AllDreamsCard({ dreams, goals, steps, tasks, picker, onShow, onNewDream }: Readonly<Props>) {
  const { count, sum, attention } = useMemo(() => addUp({ dreams, goals, steps, tasks }), [dreams, goals, steps, tasks]);
  return (
    <div className="map-tree-area">
      <div className="map-row map-card map-card--all" role="group" aria-label={tr('All dreams')}>
        <div className="map-card-head">
          <span className="map-level-icon map-level-icon--dream" aria-hidden="true"><DreamsIcon size={ICON_SIZE.bar} /></span>
          <div className="map-line">
            <TitleMenu title={tr('All dreams')} current={null} picker={{ ...picker, onAll: () => undefined }} />
          </div>
          <Button startIcon={<Plus size={ICON_SIZE.control} aria-hidden="true" />} onClick={onNewDream}>{tr('New dream')}</Button>
        </div>
        <div className="map-card-facts">
          <span className="map-card-counts">{count === 1 ? tr('1 dream') : tr('{count} dreams', { count })} · {countsText(sum)}</span>
          <DreamSummary counts={attention} hasTasks={attention.tasks > 0} onShow={onShow} />
        </div>
      </div>
    </div>
  );
}
