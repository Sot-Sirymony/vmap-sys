import './Roadmap.css';
import { ChevronDown, ChevronRight, CornerDownRight, Route, Split } from 'lucide-react';
import { useState, type MouseEvent } from 'react';
import { Link } from 'react-router';
import { ICON_SIZE } from '../../../design/sizes';
import { tr } from '../../../i18n/translate';
import type { Dream } from '../../../types/vision';
import { ProgressBar } from '../../common/ProgressBar';
import { StatusChip } from '../../common/StatusChip';
import { DreamsIcon, GoalsIcon, StepsIcon, TasksIcon } from '../../common/concept-icons';
import type { RecordKind } from '../../record-detail/RecordDetail';
import type { Roadmap, RoadmapGoal, RoadmapStep } from './roadmapModel';

type Open = (kind: RecordKind, id: number, focusBack: () => HTMLElement) => void;

/** Opens the record, and gives the focus back to the box when its drawer closes. */
function opener(onOpen: Open, kind: RecordKind, id: number) {
  return (event: MouseEvent<HTMLButtonElement>) => {
    const box = event.currentTarget;
    onOpen(kind, id, () => box);
  };
}

function toggled(set: ReadonlySet<number>, id: number): Set<number> {
  const next = new Set(set);
  if (!next.delete(id)) next.add(id);
  return next;
}

/** FR-128-08: status in words with an icon, and the progress as a bar and a number. */
function State({ status, percent, title }: Readonly<{ status: string; percent: number; title: string }>) {
  const value = Math.round(percent);
  return (
    <div className="roadmap__state">
      <StatusChip status={status} />
      <span className="roadmap__progress">
        <ProgressBar value={value} label={tr('Progress of {title}', { title })} />
        <span>{value}%</span>
      </span>
    </div>
  );
}

function StepBox({ node, next, open, onToggle, onOpen }: Readonly<{
  node: RoadmapStep; next: boolean; open: boolean; onToggle: () => void; onOpen: Open;
}>) {
  const { step, tasks, after } = node;
  return (
    <li className="roadmap__step">
      <div className={`roadmap__box${next ? ' roadmap__box--next' : ''}`}>
        {next && <span className="roadmap__next"><Route size={ICON_SIZE.inline} aria-hidden />{tr('Next')}</span>}
        <div className="roadmap__head">
          <StepsIcon size={ICON_SIZE.control} aria-hidden />
          <button type="button" className="roadmap__title" onClick={opener(onOpen, 'step', step.id)}>{step.title}</button>
        </div>
        <State status={step.status} percent={step.progressPercent} title={step.title} />
        {after && (
          <p className="roadmap__note"><CornerDownRight size={ICON_SIZE.inline} aria-hidden />{tr('Starts after {title}', { title: after.title })}</p>
        )}
        {step.activePath === 'BACKUP' && (
          <p className="roadmap__note">
            <Split size={ICON_SIZE.inline} aria-hidden />
            {step.backupPath ? tr('Using the backup path: {path}', { path: step.backupPath }) : tr('Using the backup path')}
          </p>
        )}
        {tasks.length > 0 && (
          <button type="button" className="roadmap__toggle" aria-expanded={open} onClick={onToggle}
            aria-label={tr(tasks.length === 1 ? '1 task of {title}' : '{count} tasks of {title}', { count: tasks.length, title: step.title })}>
            {open ? <ChevronDown size={ICON_SIZE.control} aria-hidden /> : <ChevronRight size={ICON_SIZE.control} aria-hidden />}
            {tr(tasks.length === 1 ? '1 task' : '{count} tasks', { count: tasks.length })}
          </button>
        )}
      </div>
      {open && tasks.length > 0 && (
        <ul className="roadmap__tasks">
          {tasks.map((task) => (
            <li key={task.id} className="roadmap__task">
              <TasksIcon size={ICON_SIZE.inline} aria-hidden />
              <button type="button" className="roadmap__title" onClick={opener(onOpen, 'task', task.id)}>{task.title}</button>
              <StatusChip status={task.status} />
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

function GoalRow({ node, nextStepId, onOpen, closed, onToggleGoal, openSteps, onToggleStep }: Readonly<{
  node: RoadmapGoal; nextStepId: number | null; onOpen: Open; closed: boolean; onToggleGoal: () => void;
  openSteps: ReadonlySet<number>; onToggleStep: (id: number) => void;
}>) {
  const { goal, steps } = node;
  return (
    <li className={`roadmap__goal${!closed && steps.length > 0 ? ' roadmap__goal--branched' : ''}`}>
      <div className="roadmap__box roadmap__box--goal">
        <div className="roadmap__head">
          <GoalsIcon size={ICON_SIZE.control} aria-hidden />
          <button type="button" className="roadmap__title" onClick={opener(onOpen, 'goal', goal.id)}>{goal.title}</button>
        </div>
        <State status={goal.status} percent={goal.progressPercent} title={goal.title} />
        {steps.length > 0 && (
          <button type="button" className="roadmap__toggle" aria-expanded={!closed} onClick={onToggleGoal}
            aria-label={tr(steps.length === 1 ? '1 step of {title}' : '{count} steps of {title}', { count: steps.length, title: goal.title })}>
            {closed ? <ChevronRight size={ICON_SIZE.control} aria-hidden /> : <ChevronDown size={ICON_SIZE.control} aria-hidden />}
            {tr(steps.length === 1 ? '1 step' : '{count} steps', { count: steps.length })}
          </button>
        )}
      </div>
      {!closed && steps.length > 0 && (
        <ol className="roadmap__steps" aria-label={tr('Steps of {title}', { title: goal.title })}>
          {steps.map((step) => (
            <StepBox key={step.step.id} node={step} next={step.step.id === nextStepId} open={openSteps.has(step.step.id)}
              onToggle={() => onToggleStep(step.step.id)} onOpen={onOpen} />
          ))}
        </ol>
      )}
    </li>
  );
}

/**
 * V128 (FR-128-04 to FR-128-10): the dream at the top, its goals down the middle, and each goal's steps beside it,
 * on one side and then the other. The reading order is the path order.
 */
export function RoadmapView({ dream, roadmap, onOpen }: Readonly<{ dream: Dream; roadmap: Roadmap; onOpen: Open }>) {
  const [closedGoals, setClosedGoals] = useState<ReadonlySet<number>>(() => new Set());
  const [openSteps, setOpenSteps] = useState<ReadonlySet<number>>(() => new Set());
  return (
    <div className="roadmap">
      <div className="roadmap__box roadmap__box--dream">
        <div className="roadmap__head">
          <DreamsIcon size={ICON_SIZE.control} aria-hidden />
          <Link className="roadmap__title" to={`/dreams/${dream.id}`}>{dream.title}</Link>
        </div>
        <State status={dream.status} percent={roadmap.progress} title={dream.title} />
      </div>
      <ol className="roadmap__path" aria-label={tr('Roadmap of {title}', { title: dream.title })}>
        {roadmap.goals.map((node) => (
          <GoalRow key={node.goal.id} node={node} nextStepId={roadmap.nextStepId} onOpen={onOpen}
            closed={closedGoals.has(node.goal.id)} onToggleGoal={() => setClosedGoals((set) => toggled(set, node.goal.id))}
            openSteps={openSteps} onToggleStep={(id) => setOpenSteps((set) => toggled(set, id))} />
        ))}
      </ol>
    </div>
  );
}
