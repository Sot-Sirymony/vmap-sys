import { useState, type FormEvent, type ReactNode } from 'react';
import { archiveDream, getDreamArchiveImpact, restoreDream } from '../api/dreamApi';
import { archiveGoal, createGoal, getGoalArchiveImpact, restoreGoal } from '../api/goalApi';
import { archiveStep, createStep, getStepArchiveImpact, restoreStep } from '../api/stepApi';
import { archiveTask, createTask, restoreTask } from '../api/taskApi';
import { Button } from '../components/common/Button';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { Field } from '../components/common/Field';
import { FormError } from '../components/common/FormError';
import { FormErrorScope } from '../components/common/formErrorScope';
import { Input } from '../components/common/Input';
import { Modal } from '../components/common/Modal';
import { Select } from '../components/common/Select';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useDialogAction } from './useDialogAction';
import { tr } from '../i18n/translate';
import type { Dream, Goal, Priority, VisionStep } from '../types/vision';
import { formatDate } from '../i18n/formatDate';
import { askServer, fieldFailure } from '../utils/formErrors';
import type { TimelineKind } from '../utils/timeline';

/** A timeline row the actions work on: enough to find the record and say its name. */
export type TimelineActionTarget = { kind: TimelineKind; id: number; dreamId: number; title: string };

const CHILD_KIND: Record<Exclude<TimelineKind, 'task'>, Exclude<TimelineKind, 'dream'>> = {
  dream: 'goal',
  goal: 'step',
  step: 'task',
};

const ADD_TITLE: Record<Exclude<TimelineKind, 'dream'>, string> = {
  goal: tr('Add a goal'),
  step: tr('Add a step'),
  task: tr('Add a task'),
};

const PRIORITIES: { value: Priority; label: string }[] = [
  { value: 'LOW', label: tr('Low') },
  { value: 'MEDIUM', label: tr('Medium') },
  { value: 'HIGH', label: tr('High') },
  { value: 'CRITICAL', label: tr('Critical') },
];

type Options = {
  token: string | null;
  /** The plan's steps, to number a new step after its siblings. */
  steps: VisionStep[];
  /** V38.17: the plan's goals and dreams, so a task added with no due date takes its step's, goal's or dream's date. */
  goals?: Goal[];
  dreams?: Dream[];
  /** Reloads the plan after a change. */
  onChanged: () => Promise<void>;
  /** Called after a dream is archived, e.g. to leave a page that showed only that dream. */
  onDreamArchived?: (dreamId: number) => void;
};

type AddState = { parent: TimelineActionTarget; kind: Exclude<TimelineKind, 'dream'> };

/**
 * Add, archive and restore from the timeline, without leaving it. Editing
 * still opens the existing edit forms, so every rule lives in one place.
 * The server checks every change (business rules 1 to 6, BR-40, FR-64).
 */
export function useTimelineActions({ token, steps, goals = [], dreams = [], onChanged, onDreamArchived }: Options) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [adding, setAdding] = useState<AddState | null>(null);
  const [title, setTitle] = useState('');
  const [owner, setOwner] = useState('');
  const [priority, setPriority] = useState<Priority>('MEDIUM');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const addAction = useDialogAction();
  const { running: saving, failure: addFailure } = addAction;
  const [archiving, setArchiving] = useState<{ target: TimelineActionTarget; message: string } | null>(null);
  const [actionError, setActionError] = useState('');

  function addChild(parent: TimelineActionTarget) {
    if (parent.kind === 'task') return;
    setAdding({ parent, kind: CHILD_KIND[parent.kind] });
    setTitle('');
    setOwner(user?.fullName ?? '');
    setPriority('MEDIUM');
    setStartDate('');
    setEndDate('');
    addAction.reset();
  }

  function closeAdd() {
    addAction.close();
    setAdding(null);
  }

  /** V38.17: the date a new task under this step takes when its own is left blank: the step's, goal's, then dream's. */
  function dueFallback(stepId: number): { date: string; parent: 'step' | 'goal' | 'dream' } | null {
    const step = steps.find((item) => item.id === stepId);
    const goal = step ? goals.find((item) => item.id === step.goalId) : undefined;
    const dream = goal ? dreams.find((item) => item.id === goal.dreamId) : undefined;
    if (step?.targetDate) return { date: step.targetDate, parent: 'step' };
    if (goal?.targetDate) return { date: goal.targetDate, parent: 'goal' };
    return dream?.targetDate ? { date: dream.targetDate, parent: 'dream' } : null;
  }

  async function submitAdd(event: FormEvent) {
    event.preventDefault();
    if (!adding || !token) return;
    const { parent, kind } = adding;
    const taskDue = kind === 'task' ? endDate || dueFallback(parent.id)?.date || '' : '';
    if (kind === 'task' && !taskDue) {
      addAction.setFailure(fieldFailure({ dueDate: tr('Its step, goal and dream have no date, so choose a due date.') }));
      return;
    }
    const added = await addAction.run(async () => {
      if (kind === 'goal') {
        await createGoal(token, {
          dreamId: parent.id, title: title.trim(), priority, status: 'NOT_STARTED',
          moonshot: false, scheduleMode: 'BOTTOM_UP', startDate: startDate || null, targetDate: endDate || undefined,
        });
      } else if (kind === 'step') {
        const nextSequence = steps.filter((step) => step.goalId === parent.id)
          .reduce((max, step) => Math.max(max, step.sequenceNumber), 0) + 1;
        await createStep(token, {
          goalId: parent.id, title: title.trim(), owner: owner.trim(), sequenceNumber: nextSequence,
          complex: false, priority, startDate: startDate || null, targetDate: endDate || undefined, status: 'NOT_STARTED',
        });
      } else {
        await createTask(token, {
          stepId: parent.id, title: title.trim(), owner: owner.trim(), priority,
          startDate: startDate || undefined, dueDate: taskDue, status: 'NOT_STARTED', progressPercent: 0,
        });
      }
    }, tr('Unable to add.'));
    if (added) {
      setAdding(null);
      showToast(tr('Added "{title}".', { title: title.trim() }));
      await onChanged();
    }
  }

  async function archiveMessage(target: TimelineActionTarget) {
    if (!token) return '';
    try {
      if (target.kind === 'dream') {
        const impact = await getDreamArchiveImpact(token, target.id);
        return tr('Archiving "{title}" also archives {goals} goal(s), {steps} step(s), and {tasks} task(s). Everything can be restored later with "Show archived".', { title: target.title, goals: impact.goals, steps: impact.steps, tasks: impact.tasks });
      }
      if (target.kind === 'goal') {
        const impact = await getGoalArchiveImpact(token, target.id);
        return tr('Archiving "{title}" also archives {steps} step(s) and {tasks} task(s). Everything can be restored later with "Show archived".', { title: target.title, steps: impact.steps, tasks: impact.tasks });
      }
      if (target.kind === 'step') {
        const impact = await getStepArchiveImpact(token, target.id);
        return tr('Archiving "{title}" also archives {tasks} task(s). Everything can be restored later with "Show archived".', { title: target.title, tasks: impact.tasks });
      }
    } catch {
      // Fall through to the plain question.
    }
    return tr('Archive "{title}"? You can bring it back later with "Show archived".', { title: target.title });
  }

  async function archive(target: TimelineActionTarget) {
    setActionError('');
    const fallback = tr('Archive "{title}"? You can bring it back later with "Show archived".', { title: target.title });
    // Show the question at once; swap in the cascade counts when they arrive.
    setArchiving({ target, message: fallback });
    const message = await archiveMessage(target);
    setArchiving((current) => (current && current.target === target ? { target, message } : current));
  }

  /** V94: a refusal is thrown for the question to show; it closes only once the item is archived. */
  async function confirmArchive(target: TimelineActionTarget) {
    if (!token) return;
    const send = { dream: archiveDream, goal: archiveGoal, step: archiveStep, task: archiveTask }[target.kind];
    await askServer(() => send(token, target.id), tr('Unable to archive.'), { onGone: () => void onChanged() });
    showToast(tr('Archived "{title}".', { title: target.title }), {
      action: { label: tr('Undo'), onClick: () => void restore(target) },
    });
    await onChanged();
    if (target.kind === 'dream') onDreamArchived?.(target.id);
  }

  async function restore(target: TimelineActionTarget) {
    setActionError('');
    if (!token) return;
    try {
      if (target.kind === 'dream') await restoreDream(token, target.id);
      else if (target.kind === 'goal') await restoreGoal(token, target.id);
      else if (target.kind === 'step') await restoreStep(token, target.id);
      else await restoreTask(token, target.id);
      showToast(tr('Restored "{title}".', { title: target.title }));
      await onChanged();
    } catch (restoreError) {
      setActionError(restoreError instanceof Error ? restoreError.message : tr('Unable to restore.'));
    }
  }

  const needsOwner = adding?.kind === 'step' || adding?.kind === 'task';
  // V38.17: every date here is optional; a task left blank takes its step's, goal's or dream's date.
  const endLabel = adding?.kind === 'task' ? tr('Due Date (optional)') : tr('Target Date (optional)');
  const fallback = adding?.kind === 'task' ? dueFallback(adding.parent.id) : null;
  const DUE_WITH = {
    step: 'No date chosen: due with the step on {date}.',
    goal: 'No date chosen: due with the goal on {date}.',
    dream: 'No date chosen: due with the dream on {date}.',
  } as const;

  const dialogs: ReactNode = (
    <>
      {actionError && <ErrorMessage message={actionError} />}
      {adding && (
        <Modal title={`${ADD_TITLE[adding.kind]} · ${adding.parent.title}`} onClose={closeAdd} locked={addAction.locked}>
          <FormErrorScope failure={addFailure}>
          <form className="form-grid" onSubmit={(event) => void submitAdd(event)}>
            <Field name="title" className="field-full">
              {tr('Title')}
              <Input value={title} onChange={(event) => setTitle(event.target.value)} required autoFocus />
            </Field>
            {needsOwner && (
              <Field name="owner">
                {tr('Owner')}
                <Input value={owner} onChange={(event) => setOwner(event.target.value)} required />
              </Field>
            )}
            <Field name="priority">
              {tr('Priority')}
              <Select aria-label={tr('Priority')} value={priority} onChange={(event) => setPriority(event.target.value as Priority)}>
                {PRIORITIES.map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}
              </Select>
            </Field>
            <Field name="startDate">
              {tr('Start Date')}
              <Input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} />
            </Field>
            <Field name={adding.kind === 'task' ? 'dueDate' : 'targetDate'}>
              {endLabel}
              <Input type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} />
              {adding.kind === 'task' && !endDate && (
                <span className="field-hint">
                  {fallback
                    ? tr(DUE_WITH[fallback.parent], { date: formatDate(new Date(`${fallback.date}T00:00:00`), { year: true }) })
                    : tr('Its step, goal and dream have no date, so choose a due date.')}
                </span>
              )}
            </Field>
            <FormError failure={addFailure} slow={addAction.slow} />
            <div className="field-full row-actions dialog-actions">
              <Button type="submit" disabled={saving || !title.trim() || (needsOwner && !owner.trim())}>
                {saving ? tr('Saving...') : ADD_TITLE[adding.kind]}
              </Button>
              <Button type="button" variant="secondary" disabled={addAction.locked} onClick={closeAdd}>{tr('Cancel')}</Button>
            </div>
          </form>
          </FormErrorScope>
        </Modal>
      )}
      {archiving && (
        <ConfirmDialog
          title={tr('Confirm archive')}
          message={archiving.message}
          confirmLabel={tr('Archive')}
          busyLabel={tr('Archiving...')}
          onConfirm={() => confirmArchive(archiving.target)}
          onClose={() => setArchiving(null)}
        />
      )}
    </>
  );

  return { addChild, archive, restore, dialogs };
}
