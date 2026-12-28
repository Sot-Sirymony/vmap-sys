import { useEffect, useState } from 'react';
import { listGoals } from '../../api/goalApi';
import { listSteps } from '../../api/stepApi';
import { listTasks } from '../../api/taskApi';
import { useDialogAction } from '../../hooks/useDialogAction';
import { tr } from '../../i18n/translate';
import { Button } from '../common/Button';
import { FormError } from '../common/FormError';
import { Modal } from '../common/Modal';
import { PlaceLink } from '../in-place/PlaceLink';
import { exactPercent, type ParentKind, type ProgressExplained, type ProgressPart } from './progressParts';
import './WorkedOut.css';

/** With more children than this the list below says their numbers, not the sentence. */
const NAMED_IN_SENTENCE = 6;

function joined(values: string[]) {
  return tr('{list} and {last}', { list: values.slice(0, -1).join(', '), last: values[values.length - 1] });
}

/** FR-115-26: the rule in one sentence. */
function ruleText({ kind, parts }: ProgressExplained) {
  const count = parts.length;
  if (count === 1) {
    return { dream: tr('It has one goal, so it shows the same.'), goal: tr('It has one step, so it shows the same.'), step: tr('It has one task, so it shows the same.') }[kind];
  }
  if (count > NAMED_IN_SENTENCE) {
    return {
      dream: tr('The average of its {count} goals. Each counts the same.', { count }),
      goal: tr('The average of its {count} steps. Each counts the same.', { count }),
      step: tr('The average of its {count} tasks. Each counts the same.', { count }),
    }[kind];
  }
  const values = joined(parts.map((part) => `${exactPercent(part.value)}%`));
  return {
    dream: tr('The average of its {count} goals: {values}. Each counts the same.', { count, values }),
    goal: tr('The average of its {count} steps: {values}. Each counts the same.', { count, values }),
    step: tr('The average of its {count} tasks: {values}. Each counts the same.', { count, values }),
  }[kind];
}

/** FR-115-28: both numbers of a typed percentage. */
export function typedText({ kind, value, workedOut }: ProgressExplained) {
  const words = { typed: exactPercent(value), percent: exactPercent(workedOut) };
  return {
    dream: tr('Typed by you: {typed}%. Worked out from its goals: {percent}%.', words),
    goal: tr('Typed by you: {typed}%. Worked out from its steps: {percent}%.', words),
    step: tr('Typed by you: {typed}%. Worked out from its tasks: {percent}%.', words),
  }[kind];
}

export const workedOutLabel = ({ workedOut }: ProgressExplained) => tr('Use {percent}%', { percent: exactPercent(workedOut) });

/** FR-115-29: archived children are not on the screen, so they are counted from the server. */
async function countArchived(token: string, kind: ParentKind, id: number) {
  if (kind === 'dream') return (await listGoals(token, true)).filter((goal) => goal.dreamId === id && goal.archived).length;
  if (kind === 'goal') return (await listSteps(token, true)).filter((step) => step.goalId === id && step.archived).length;
  return (await listTasks(token, true)).filter((task) => task.stepId === id && task.archived).length;
}

function PartRow({ part, canAdd, onLeave }: Readonly<{ part: ProgressPart; canAdd: boolean; onLeave: () => void }>) {
  const percent = exactPercent(part.value);
  const isGoal = part.kind === 'goal';
  return (
    <li className="worked-out-part">
      <PlaceLink to={`/${part.kind}s/${part.id}`} onClick={onLeave}>{part.title}</PlaceLink>
      <span className="worked-out-percent">{percent}%</span>
      {(part.empty || part.typed || part.hidden) && (
        <span className="worked-out-note">
          {part.empty && (isGoal ? tr('No steps yet: counts as {percent}%.', { percent }) : tr('No tasks yet: counts as {percent}%.', { percent }))}
          {part.typed && tr('Typed by you.')}
          {part.hidden && <> {tr('Hidden')}</>}
          {part.empty && canAdd && part.value < 100 && (
            <> <PlaceLink to={isGoal ? `/steps?create=step&parent=${part.id}` : `/tasks?create=task&parent=${part.id}`} onClick={onLeave}>
              {isGoal ? tr('Add a step') : tr('Add a task')}
            </PlaceLink></>
          )}
        </span>
      )}
    </li>
  );
}

function WorkedOutWindow({ token, explained, onUse, onClose }: Readonly<{
  token: string;
  explained: ProgressExplained;
  onUse?: () => Promise<unknown>;
  onClose: () => void;
}>) {
  const { kind, id, title, typed, value, workedOut, parts } = explained;
  const [archived, setArchived] = useState(0);
  const action = useDialogAction({ keepsText: false });
  const exact = exactPercent(workedOut);
  const shown = String(Math.round(workedOut));

  useEffect(() => {
    let open = true;
    countArchived(token, kind, id).then((count) => { if (open) setArchived(count); }, () => undefined);
    return () => { open = false; };
  }, [token, kind, id]);

  async function use() {
    if (onUse && await action.run(onUse, tr('Unable to save the progress.'))) onClose();
  }

  return (
    <Modal title={tr('How is this worked out?')} onClose={onClose} locked={action.locked}>
      <div className="worked-out">
        <p className="worked-out-subject">{title}: {Math.round(value)}%</p>
        {typed && <p>{typedText(explained)}</p>}
        <p>{ruleText(explained)}</p>
        {exact !== shown && <p>{tr('Exactly {exact}%, shown as {shown}%.', { exact, shown })}</p>}
        <ul className="worked-out-parts">
          {parts.map((part) => <PartRow key={part.id} part={part} canAdd={onUse !== undefined} onLeave={onClose} />)}
        </ul>
        {archived > 0 && (
          <p className="worked-out-note">
            {archived === 1 ? tr('1 archived item does not count.') : tr('{count} archived items do not count.', { count: archived })}
          </p>
        )}
        <FormError failure={action.failure} slow={action.slow} />
        {typed && onUse && <div><Button variant="secondary" busy={action.running} onClick={() => void use()}>{workedOutLabel(explained)}</Button></div>}
      </div>
    </Modal>
  );
}

/** V115 (FR-115-25): a percentage that says, when pressed, where it comes from. */
export function WorkedOutButton({ token, explain, onUse, className = '', text }: Readonly<{
  token: string;
  /** Asked only when the window is open: a map can have hundreds of rows. */
  explain: () => ProgressExplained | null;
  /** Drops the typed percentage. Left out where nothing can be changed. */
  onUse?: () => Promise<unknown>;
  className?: string;
  /** What stands on the button: "50%", or "Typed". */
  text: string;
}>) {
  const [open, setOpen] = useState(false);
  const explained = open ? explain() : null;
  return (
    <>
      <button type="button" className={`worked-out-button ${className}`} 
        aria-label={`${text}. ${tr('How is this worked out?')}`} title={tr('How is this worked out?')} onClick={() => setOpen(true)}>
        {text}
      </button>
      {explained && <WorkedOutWindow token={token} explained={explained} onUse={onUse} onClose={() => setOpen(false)} />}
    </>
  );
}
