import type { ReactNode } from 'react';
import { CalendarDays } from 'lucide-react';
import { ICON_SIZE } from '../../design/sizes';
import { tr } from '../../i18n/translate';
import type { Goal } from '../../types/vision';
import { ViewRecordButton } from '../common/ListParts';
import { ProgressBar } from '../common/ProgressBar';
import { RecordCode } from '../common/RecordCode';
import { GoalMarks } from './GoalMarks';

type GoalBoardCardProps = {
  goal: Goal;
  dreamTitle?: string;
  /** "Vision area › Dream", for the tooltip and screen readers. */
  path: string;
  stepsDone: number;
  steps: number;
  /** The priority and target date, changed on the card. */
  priority: ReactNode;
  target: ReactNode;
  /** The board's status menu and ⋮. */
  status: ReactNode;
  menu: ReactNode;
  onOpen: () => void;
};

/** V145 (FR-145-11): code, priority and ⋮; title; dream, steps and date; progress; status and view. */
export function GoalBoardCard({ goal, dreamTitle, path, stepsDone, steps, priority, target, status, menu, onOpen }: Readonly<GoalBoardCardProps>) {
  return (
    <>
      <div className="board-card-head">
        <RecordCode code={goal.code} />
        {priority}
        <span className="board-card-menu">{menu}</span>
      </div>
      <strong className="board-card-title">
        <GoalMarks goal={goal} />
        <button type="button" className="record-open" onClick={onOpen}>{goal.title}</button>
      </strong>
      <p className="board-card-meta">
        {dreamTitle && (
          <span className="board-card-tag" title={path}>
            <span aria-hidden="true">{dreamTitle}</span>
            <span className="sr-only">{path}</span>
          </span>
        )}
        <span>{tr('{done} of {total} steps', { done: stepsDone, total: steps })}</span>
        <span className="board-card-due"><CalendarDays size={ICON_SIZE.inline} aria-hidden="true" />{tr('Target')} {target}</span>
      </p>
      <div className="board-card-progress">
        <ProgressBar value={Number(goal.progressPercent)} />
        <span>{goal.progressPercent}%</span>
      </div>
      <div className="board-card-foot row-actions">
        {status}
        <ViewRecordButton className="board-card-view" label={tr('View goal')} onClick={onOpen} />
      </div>
    </>
  );
}
