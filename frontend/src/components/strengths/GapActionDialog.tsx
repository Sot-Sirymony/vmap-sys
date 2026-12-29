import { type FormEvent, useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Typography from '@mui/material/Typography';
import { listSteps } from '../../api/stepApi';
import { setGapNextAction } from '../../api/strengthsApi';
import { listTasks } from '../../api/taskApi';
import { useDialogAction } from '../../hooks/useDialogAction';
import { useI18n } from '../../i18n/I18nContext';
import type { Goal, SelfAssessmentItem } from '../../types/vision';
import { Button } from '../common/Button';
import { FormError } from '../common/FormError';
import { Input } from '../common/Input';
import { Modal } from '../common/Modal';

type GapActionDialogProps = {
  token: string;
  item: SelfAssessmentItem;
  /** The goals of the gap's dream. */
  goals: Goal[];
  onSaved: () => Promise<void>;
  onClose: () => void;
};

type Choice = { value: string; title: string };

const NEW = 'new';

/** V134 (FR-134-22): the next action of a top gap: a new step with a date, or a step or task that is there already. */
export function GapActionDialog({ token, item, goals, onSaved, onClose }: Readonly<GapActionDialogProps>) {
  const { t } = useI18n();
  const action = useDialogAction();
  const [choice, setChoice] = useState(NEW);
  const [choices, setChoices] = useState<Choice[]>([]);
  const [title, setTitle] = useState('');
  const [goalId, setGoalId] = useState(goals.length > 0 ? String(goals[0].id) : '');
  const [targetDate, setTargetDate] = useState('');

  useEffect(() => {
    const goalIds = new Set(goals.map((goal) => goal.id));
    // Without the lists a new step can still be added, so a failure here only leaves them out.
    Promise.all([listSteps(token), listTasks(token)]).then(([steps, tasks]) => {
      const open = steps.filter((step) => goalIds.has(step.goalId) && !step.archived && step.status !== 'COMPLETED');
      const stepIds = new Set(open.map((step) => step.id));
      setChoices([
        ...open.map((step) => ({ value: `step-${step.id}`, title: t('Step: {title}', { title: step.title }) })),
        ...tasks.filter((task) => stepIds.has(task.stepId) && !task.archived && task.status !== 'COMPLETED')
          .map((task) => ({ value: `task-${task.id}`, title: t('Task: {title}', { title: task.title }) })),
      ]);
    }).catch(() => setChoices([]));
  }, [token, goals, t]);

  const isNew = choice === NEW;
  const ready = !isNew || Boolean(title.trim() && goalId && targetDate);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!ready) return;
    const [kind, id] = choice.split('-');
    const existing = kind === 'step' ? { stepId: Number(id) } : { taskId: Number(id) };
    const request = isNew ? { goalId: Number(goalId), title: title.trim(), targetDate } : existing;
    if (await action.run(() => setGapNextAction(token, item.id, request), t('The next action could not be saved.'))) {
      onClose();
      await onSaved();
    }
  }

  return (
    <Modal title={t('What will you do next?')} onClose={onClose} locked={action.locked}>
      <Box component="form" onSubmit={(event) => void save(event)} sx={{ display: 'grid', gap: 1.5, pt: 1 }}>
        <Typography variant="body2" sx={{ fontWeight: 600 }}>{item.description}</Typography>
        {goals.length === 0 && <Alert severity="info">{t('This dream has no goals yet. An action belongs to a goal, so add a goal first.')}</Alert>}
        <Select size="small" fullWidth value={choice} SelectDisplayProps={{ 'aria-label': t('Next action') }} onChange={(event) => setChoice(event.target.value)}>
          <MenuItem value={NEW}>{t('A new step')}</MenuItem>
          {choices.map((option) => <MenuItem key={option.value} value={option.value}>{option.title}</MenuItem>)}
        </Select>
        {isNew && (
          <>
            <label>
              {t('What will you do?')}
              <Input value={title} maxLength={220} onChange={(event) => setTitle(event.target.value)} />
            </label>
            {goals.length > 1 && (
              <Select size="small" fullWidth value={goalId} SelectDisplayProps={{ 'aria-label': t('Goal') }} onChange={(event) => setGoalId(event.target.value)}>
                {goals.map((goal) => <MenuItem key={goal.id} value={String(goal.id)}>{goal.title}</MenuItem>)}
              </Select>
            )}
            <label>
              {t('By when?')}
              <Input type="date" value={targetDate} onChange={(event) => setTargetDate(event.target.value)} />
            </label>
          </>
        )}
        <FormError failure={action.failure} slow={action.slow} />
        <Box className="dialog-actions" sx={{ display: 'flex', gap: 1 }}>
          <Button type="submit" disabled={!ready} busy={action.running}>{t('Save')}</Button>
          <Button variant="secondary" disabled={action.locked} onClick={onClose}>{t('Cancel')}</Button>
        </Box>
      </Box>
    </Modal>
  );
}
