import { useState } from 'react';
import Box from '@mui/material/Box';
import FormControlLabel from '@mui/material/FormControlLabel';
import MuiButton from '@mui/material/Button';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import Skeleton from '@mui/material/Skeleton';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { formatDate } from '../../i18n/formatDate';
import { tr } from '../../i18n/translate';
import type { DraftGoal, Dream, Goal, PlanDraftContent, RefineAction, VisionStep } from '../../types/vision';
import { Button } from '../common/Button';
import { StatusBadge } from '../common/StatusBadge';
import { CHANGE_CHOICES } from './goalStep';
import { Disclosure } from './parts';

/** A YYYY-MM-DD date in the user's language, with the year. */
export const dayText = (date: string) => formatDate(new Date(`${date.slice(0, 10)}T00:00:00`), { year: true });

/**
 * FR-58-01: the dream in view while choosing goals, sticky at the top of the
 * step. On a phone it is one line that opens (FR-58-19).
 */
export function DreamStrip({ dream, onEditDream }: { dream: Dream; onEditDream: () => void }) {
  const [open, setOpen] = useState(false);
  const success = dream.successDefinition?.trim();
  return (
    <Box component="section" aria-label={tr('Your dream')} data-testid="goals-dream-strip"
      sx={{ position: 'sticky', top: 0, zIndex: 2, bgcolor: 'var(--style-card-bg)', borderBottom: 1, borderColor: 'divider', py: 1,
        display: 'grid', gap: 0.25 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Typography variant="subtitle2" component="p" sx={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {dream.title}
        </Typography>
        <MuiButton size="small" aria-expanded={open} sx={{ display: { xs: 'inline-flex', sm: 'none' } }} onClick={() => setOpen(!open)}>
          {open ? tr('Hide the dream') : tr('Show the dream')}
        </MuiButton>
      </Box>
      <Box sx={{ display: { xs: open ? 'grid' : 'none', sm: 'grid' }, gap: 0.25 }}>
        {success ? (
          <Typography variant="body2">{tr('Done when: {success}', { success })}</Typography>
        ) : (
          <Typography variant="body2" color="text.secondary">
            {tr('No success line yet')} · <MuiButton size="small" sx={{ p: 0, minWidth: 0 }} onClick={onEditDream}>{tr('Add it')}</MuiButton>
          </Typography>
        )}
        <Typography variant="body2" color="text.secondary">
          {dream.targetDate ? tr('By {date}', { date: dayText(dream.targetDate) }) : tr('No date yet')}
        </Typography>
      </Box>
    </Box>
  );
}

/**
 * FR-58-09: change the suggestions the user has not edited or kept. Each
 * choice says what it does; the heading says how many will change.
 */
export function ChangeSuggestions({ replaceable, suggested, busy, onChange }: {
  replaceable: number;
  suggested: number;
  busy: boolean;
  onChange: (action: RefineAction, note: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [action, setAction] = useState<RefineAction | null>(null);
  const [note, setNote] = useState('');
  if (suggested === 0) {
    return null;
  }
  if (replaceable === 0) {
    return (
      <Box>
        <Button variant="secondary" disabled>{tr('Change suggestions')}</Button>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
          {tr('Nothing to change: every suggestion is edited or kept.')}
        </Typography>
      </Box>
    );
  }
  return (
    <Box sx={{ display: 'grid', gap: 1 }}>
      <Box>
        <Button variant="secondary" aria-expanded={open} onClick={() => setOpen(!open)}>{tr('Change suggestions')}</Button>
      </Box>
      {open && (
        <Box component="section" aria-labelledby="pb-change-heading"
          sx={{ display: 'grid', gap: 1, p: 1.5, borderRadius: 'var(--style-radius-control)', bgcolor: 'action.hover' }}>
          <Typography id="pb-change-heading" variant="body2" sx={{ fontWeight: 600 }}>
            {tr('Changes {count} suggestions you have not edited or kept', { count: replaceable })}
          </Typography>
          <RadioGroup aria-labelledby="pb-change-heading" value={action ?? ''} onChange={(event) => setAction(event.target.value as RefineAction)}>
            {CHANGE_CHOICES.map((choice) => (
              <FormControlLabel key={choice.action} value={choice.action} control={<Radio size="small" />}
                label={(
                  <Box component="span" sx={{ display: 'grid' }}>
                    <span>{tr(choice.label)}</span>
                    <Typography component="span" variant="caption" color="text.secondary">{tr(choice.line)}</Typography>
                  </Box>
                )} />
            ))}
          </RadioGroup>
          <TextField size="small" label={tr('Anything else? (optional)')} value={note}
            slotProps={{ htmlInput: { maxLength: 300 } }} onChange={(event) => setNote(event.target.value)} />
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            <Button disabled={busy || !action} onClick={() => {
              if (action) {
                onChange(action, note.trim());
                setOpen(false);
              }
            }}>{tr('Change them')}</Button>
            <Button variant="text" onClick={() => setOpen(false)}>{tr('Cancel')}</Button>
          </Box>
        </Box>
      )}
    </Box>
  );
}

/**
 * FR-58-12: the user's own check that the goals add up to the dream. It is
 * kept in the draft and never blocks (§7.6).
 */
export function CoverageCheck({ dream, content, count, aiReady, busy, onAnswer, onNote, onAddGoal, onSuggest, onEditDream }: {
  dream: Dream;
  content: PlanDraftContent;
  count: number;
  aiReady: boolean;
  busy: boolean;
  onAnswer: (answer: 'YES' | 'NOT_YET') => void;
  onNote: (note: string) => void;
  onAddGoal: () => void;
  onSuggest: () => void;
  onEditDream: () => void;
}) {
  if (count === 0) {
    return null;
  }
  const success = dream.successDefinition?.trim();
  if (!success) {
    // Q-58-4: nothing to check against yet.
    return (
      <Typography variant="body2" color="text.secondary">
        {tr("Add your dream's success line to check this")} · <MuiButton size="small" sx={{ p: 0, minWidth: 0 }} onClick={onEditDream}>{tr('Add it')}</MuiButton>
      </Typography>
    );
  }
  const answer = content.goalsCover || null;
  return (
    <Box component="section" aria-labelledby="pb-coverage" data-testid="goals-coverage"
      sx={{ display: 'grid', gap: 1, p: 1.5, border: 1, borderColor: 'divider', borderRadius: 'var(--style-radius-control)' }}>
      <Typography id="pb-coverage" variant="body2" sx={{ fontWeight: 600 }}>
        {tr("If all {count} goals are done, will this be true: '{success}'?", { count, success })}
      </Typography>
      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }} role="group" aria-labelledby="pb-coverage">
        <Button variant={answer === 'YES' ? 'primary' : 'secondary'} aria-pressed={answer === 'YES'} onClick={() => onAnswer('YES')}>{tr('Yes')}</Button>
        <Button variant={answer === 'NOT_YET' ? 'primary' : 'secondary'} aria-pressed={answer === 'NOT_YET'} onClick={() => onAnswer('NOT_YET')}>
          {tr('Not yet')}
        </Button>
      </Box>
      {answer === 'YES' && <Typography variant="body2" color="text.secondary" role="status">{tr('Good. Next, the steps for each goal.')}</Typography>}
      {answer === 'NOT_YET' && (
        <>
          <TextField size="small" label={tr('What is still missing?')} value={content.coverageNote ?? ''} multiline
            helperText={tr('Optional. Kept for your next goal suggestions.')}
            slotProps={{ htmlInput: { maxLength: 300 } }} onChange={(event) => onNote(event.target.value)} />
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            <Button variant="secondary" onClick={onAddGoal}>{tr('Add a goal')}</Button>
            {aiReady && <Button disabled={busy} onClick={onSuggest}>{tr('Suggest a goal for this')}</Button>}
          </Box>
        </>
      )}
    </Box>
  );
}

/** FR-58-14: goals already in the plan, folded, each with its measure, date, status and steps. */
export function ExistingGoals({ goals, planGoals, planSteps, onAddSteps }: {
  goals: DraftGoal[];
  planGoals: Goal[];
  planSteps: VisionStep[];
  onAddSteps: (goalKey: string) => void;
}) {
  if (goals.length === 0) {
    return null;
  }
  return (
    <Disclosure label={tr('Already in your plan ({count})', { count: goals.length })}>
      {goals.map((goal) => {
        const plan = planGoals.find((item) => item.id === goal.existingId);
        const steps = planSteps.filter((step) => step.goalId === goal.existingId && !step.archived).length;
        const details = [plan?.successCriteria?.trim(), goal.targetDate ? tr('By {date}', { date: dayText(goal.targetDate) }) : null,
          tr('{count} steps', { count: steps })].filter(Boolean).join(' · ');
        return (
          <Box key={goal.key} data-testid="goals-existing" sx={{ display: 'grid', gap: 0.5, p: 1.5, borderRadius: 'var(--style-radius-control)',
            bgcolor: 'action.hover' }}>
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>{goal.title}</Typography>
              {plan?.status && <StatusBadge status={plan.status} />}
            </Box>
            <Typography variant="body2" color="text.secondary">{details}</Typography>
            <Box>
              <MuiButton size="small" onClick={() => onAddSteps(goal.key)} aria-label={tr('Add steps to {title}', { title: goal.title })}>
                {tr('Add steps')}
              </MuiButton>
            </Box>
          </Box>
        );
      })}
    </Disclosure>
  );
}

/** FR-58-10: placeholders where suggestions will appear, hidden from screen readers, with Cancel. */
export function WaitingForGoals({ onCancel }: { onCancel: () => void }) {
  return (
    <Box sx={{ display: 'grid', gap: 1 }}>
      <Box aria-hidden="true" sx={{ display: 'grid', gap: 1 }} data-testid="goals-skeleton">
        {[0, 1, 2].map((index) => <Skeleton key={index} variant="rounded" height={72} />)}
      </Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
        <Typography variant="caption" color="text.secondary" role="status">
          {tr('Loading suggestions. Usually under 30 seconds. Cancelling still counts the request.')}
        </Typography>
        <Button variant="text" onClick={onCancel}>{tr('Cancel')}</Button>
      </Box>
    </Box>
  );
}
