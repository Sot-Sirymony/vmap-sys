import type { ReactNode } from 'react';
import { CalendarDays, ListChecks } from 'lucide-react';
import { Link } from 'react-router';
import { Button } from '../common/Button';
import { OwnerInitials } from '../common/OwnerInitials';
import { ProgressBar } from '../common/ProgressBar';
import { PriorityBadge } from '../common/PriorityBadge';
import { RecordCode } from '../common/RecordCode';
import { RelativeDate } from '../common/RelativeDate';
import { StatusBadge } from '../common/StatusBadge';
import { FollowUpSourceIcon } from '../follow-ups/FollowUpSource';
import { ICON_SIZE } from '../../design/sizes';
import { tr } from '../../i18n/translate';
import type { ChecklistCount, FollowUp, TaskItem } from '../../types/vision';
import { canBreakDown, isRepeatedlyBlocked } from '../../utils/taskBreakdown';
import { ViewButton } from '../planning/ListCells';
import { STUCK_ACTIONS } from '../../utils/terms';

type TaskBoardCardProps = {
  task: TaskItem;
  /** The step the task sits on, and the goal above it. */
  stepTitle?: string;
  goalTitle?: string;
  followUp?: FollowUp;
  checklist?: ChecklistCount;
  /** The task's step has an ideal partner profile. */
  hasPartnerProfile: boolean;
  /** Tracker shows a Blocked lozenge on the card as well (a style token). */
  showBlockedLozenge: boolean;
  /** Under 600 px the card stays as in V86 (NFR-88-05). */
  isPhone: boolean;
  /** The phone card's note for a task blocked again and again. */
  phoneRepeatedNote: ReactNode;
  onOpen: () => void;
  onGetHelp: () => void;
  onBreakDown: () => void;
  /** V103 (FR-103-23): the date and the priority, changed on the card. */
  due?: ReactNode;
  priority?: ReactNode;
  /** V144 (FR-144-12): the board's status menu and ⋮, placed by the card. */
  status?: ReactNode;
  menu?: ReactNode;
};

/**
 * A task on the board (BRD 41 §4.3, V88 FR-88-10, V144 FR-144-12): code,
 * priority and ⋮; title; step and due date; progress; what blocks it; then the
 * status menu, the view button and the owner.
 */
export function TaskBoardCard(props: TaskBoardCardProps) {
  const { task, stepTitle, goalTitle, followUp, checklist, isPhone, onOpen } = props;
  const path = [goalTitle, stepTitle].filter(Boolean).join(' › ');
  return (
    <>
      <div className="board-card-head">
        <RecordCode code={task.code} />
        {props.priority ?? <PriorityBadge priority={task.priority} />}
        {followUp && <FollowUpSourceIcon followUp={followUp} />}
        {checklist && (
          <span className="checklist-count" aria-label={tr('Checklist: {done} of {total} done', { done: checklist.done, total: checklist.total })}>
            <ListChecks size={ICON_SIZE.inline} aria-hidden />{checklist.done}/{checklist.total}
          </span>
        )}
        {props.menu && <span className="board-card-menu">{props.menu}</span>}
      </div>
      <strong className="board-card-title">
        <button type="button" className="record-open" onClick={onOpen}>{task.title}</button>
      </strong>
      <p className="board-card-meta">
        {stepTitle && (isPhone ? <span className="board-card-tag">{stepTitle}</span> : (
          // FR-88-07: one line, with the full path in the tooltip and for screen readers.
          <span className="board-card-tag" title={path}>
            <span aria-hidden="true">{stepTitle}</span>
            <span className="sr-only">{path}</span>
          </span>
        ))}
        <span className="board-card-due"><CalendarDays size={ICON_SIZE.inline} aria-hidden="true" />{tr('Due')} {props.due ?? <RelativeDate date={task.dueDate} completed={task.status === 'COMPLETED'} />}</span>
      </p>
      <div className="board-card-progress">
        <ProgressBar value={Number(task.progressPercent)} />
        <span>{task.progressPercent}%</span>
      </div>
      {task.status === 'BLOCKED' && props.showBlockedLozenge && <StatusBadge status="BLOCKED" />}
      {task.blockerReason && <p className="task-card-blocker" title={isPhone ? undefined : task.blockerReason}>{task.blockerReason}</p>}
      {isPhone ? <PhoneStuckPart {...props} /> : <StuckPart {...props} />}
      <div className="board-card-foot row-actions">
        {props.status}
        <ViewButton label={tr('View task')} className="board-card-view" onClick={onOpen} />
        <OwnerInitials owner={task.owner} />
      </div>
    </>
  );
}

/** FR-88-08: the two ways out side by side, then short links. */
function StuckPart({ task, hasPartnerProfile, onGetHelp, onBreakDown }: TaskBoardCardProps) {
  const blocked = task.status === 'BLOCKED';
  const repeated = isRepeatedlyBlocked(task);
  const obstacleLink = `/obstacles?create=obstacle&taskId=${task.id}&stepId=${task.stepId}&title=${encodeURIComponent(task.blockerReason ?? task.title)}`;
  return (
    <>
      {repeated && (
        <p className="board-card-note">
          {tr('Blocked {count} times. Break it down, or add an obstacle on this task.', { count: task.blockedCount ?? 0 })}
        </p>
      )}
      {canBreakDown(task) && (
        <div className="board-card-help">
          {blocked && <Button type="button" variant="secondary" onClick={onGetHelp}>{tr(STUCK_ACTIONS.getHelp)}</Button>}
          {/* The short label, so both fit side by side at 260 px; the tooltip has the usual one. */}
          <Button type="button" variant="secondary" title={tr(STUCK_ACTIONS.breakDown)} onClick={onBreakDown}>{tr('Break it down')}</Button>
        </div>
      )}
      {repeated && <Link className="board-card-link" to={obstacleLink}>{tr('Add an obstacle on this task')}</Link>}
      {blocked && hasPartnerProfile && <Link className="board-card-link" to="/partners">{tr('See the ideal partner')}</Link>}
    </>
  );
}

/** The same choices as V86 lays them out on a phone. */
function PhoneStuckPart({ task, hasPartnerProfile, phoneRepeatedNote, onGetHelp, onBreakDown }: TaskBoardCardProps) {
  const blocked = task.status === 'BLOCKED';
  return (
    <>
      {blocked && !task.archived && <Button type="button" variant="secondary" onClick={onGetHelp}>{tr(STUCK_ACTIONS.getHelp)}</Button>}
      {blocked && hasPartnerProfile && <p><Link to="/partners">{tr('Ideal partner profile defined for this step →')}</Link></p>}
      {isRepeatedlyBlocked(task) ? phoneRepeatedNote : canBreakDown(task) && (
        <Button type="button" variant="secondary" onClick={onBreakDown}>{tr(STUCK_ACTIONS.breakDown)}</Button>
      )}
    </>
  );
}
