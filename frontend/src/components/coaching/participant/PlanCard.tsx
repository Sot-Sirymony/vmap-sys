import { useState } from 'react';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import Chip from '@mui/material/Chip';
import FormControlLabel from '@mui/material/FormControlLabel';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import Typography from '@mui/material/Typography';
import { formatDate } from '../../../i18n/formatDate';
import { tr } from '../../../i18n/translate';
import type { CoachParticipantDetail, VisionStep } from '../../../types/vision';
import { localDateIso } from '../../../utils/localDate';
import { Button } from '../../common/Button';
import { RelativeDate } from '../../common/RelativeDate';
import { StatusBadge } from '../../common/StatusBadge';

/** V111 (FR-111-08): late by the participant's day, not the coach's. */
const isLateOrBlocked = (step: VisionStep, today: string) =>
  step.status === 'BLOCKED' || (step.status !== 'COMPLETED' && Boolean(step.targetDate) && step.targetDate! < today);

/**
 * The participant's plan, read-only (BR-104-3): nothing here changes it. V104: a comment can be
 * started from a goal or step (FR-104-17), and late and blocked steps can be shown alone (FR-104-20).
 */
export function PlanCard({ detail, onComment }: Readonly<{ detail: CoachParticipantDetail; onComment: (target: string) => void }>) {
  const [onlyLate, setOnlyLate] = useState(false);
  const steps = onlyLate ? detail.steps.filter((step) => isLateOrBlocked(step, detail.today ?? localDateIso())) : detail.steps;
  const goals = onlyLate ? detail.goals.filter((goal) => steps.some((step) => step.goalId === goal.id)) : detail.goals;
  const dreams = onlyLate ? detail.dreams.filter((dream) => goals.some((goal) => goal.dreamId === dream.id)) : detail.dreams;

  return (
    <Card component="section" aria-label={tr('Plan')}>
      <CardHeader title={tr('Plan')} subheader={tr('Dreams, goals and steps, read-only')} />
      <CardContent sx={{ pt: 0 }}>
        {detail.steps.length > 0 && (
          <FormControlLabel
            control={<Switch checked={onlyLate} onChange={(event) => setOnlyLate(event.target.checked)} />}
            label={tr('Late and blocked steps only')}
          />
        )}
        {detail.dreams.length === 0 && <Typography variant="body2">{tr('No dreams yet.')}</Typography>}
        {onlyLate && steps.length === 0 && <Typography variant="body2">{tr('No step is late or blocked.')}</Typography>}
        <Stack spacing={2}>
          {dreams.map((dream) => (
            <Box key={dream.id}>
              <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
                <Typography variant="subtitle1" component="h3" sx={{ fontWeight: 600 }}>{dream.title}</Typography>
                <StatusBadge status={dream.status} />
                {/* V31 v2 (DC-FR-67): only whether and when; never the draft, the chat or the check. */}
                {(() => {
                  const guided = detail.guidePlans?.find((plan) => plan.dreamId === dream.id);
                  return guided ? (
                    <Chip size="small" variant="outlined"
                      label={tr('Planned with the Dream Coach on {date}', { date: formatDate(new Date(guided.finishedAt)) })} />
                  ) : null;
                })()}
              </Box>
              {goals.filter((goal) => goal.dreamId === dream.id).map((goal) => (
                <Box key={goal.id} sx={{ pl: { xs: 1, sm: 2 }, mt: 1 }}>
                  <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>{goal.title}</Typography>
                    <StatusBadge status={goal.status} />
                    <Button variant="text" aria-label={tr('Comment on {title}', { title: goal.title })} onClick={() => onComment(`GOAL:${goal.id}`)}>
                      {tr('Comment')}
                    </Button>
                  </Box>
                  <Box component="ul" sx={{ listStyle: 'none', m: 0, pl: { xs: 1, sm: 2 } }}>
                    {steps.filter((step) => step.goalId === goal.id).map((step) => {
                      const tasks = detail.tasks.filter((task) => task.stepId === step.id);
                      return (
                        <Box component="li" key={step.id} sx={{ display: 'flex', columnGap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
                          <Typography variant="body2" component="span" sx={{ overflowWrap: 'anywhere' }}>{step.title}</Typography>
                          <StatusBadge status={step.status} />
                          <Typography variant="caption" color="text.secondary" component="span">
                            {step.owner ? `${step.owner} · ` : ''}
                            {step.targetDate ? <RelativeDate date={step.targetDate} completed={step.status === 'COMPLETED'} /> : tr('No date')}
                            {tasks.length > 0 ? ` · ${tr('{done} of {total} tasks done', { done: tasks.filter((task) => task.status === 'COMPLETED').length, total: tasks.length })}` : ''}
                          </Typography>
                          <Button variant="text" aria-label={tr('Comment on {title}', { title: step.title })} onClick={() => onComment(`STEP:${step.id}`)}>
                            {tr('Comment')}
                          </Button>
                        </Box>
                      );
                    })}
                  </Box>
                </Box>
              ))}
            </Box>
          ))}
        </Stack>
      </CardContent>
    </Card>
  );
}
