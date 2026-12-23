import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Typography from '@mui/material/Typography';
import { formatDate } from '../../i18n/formatDate';
import { tr } from '../../i18n/translate';
import type { Dream, Goal, PlanDraftContent, VisionStep } from '../../types/vision';
import { workStatusLabels } from '../../utils/enumLabels';
import { acceptedGaps } from './draftModel';
import { rhythmWords } from './rhythmWords';
import { gapLine } from './StepNeeds';

const day = (value: string) => formatDate(new Date(`${value}T00:00:00`), { year: true });

/**
 * V31 v1 step 3 (DC-FR-51): the whole plan as a tree, dream to goals, steps
 * and tasks, with gaps, helpers and risks; items already saved are marked.
 */
export function PlanTree({ content, dream, existingGoals, existingSteps }: {
  content: PlanDraftContent;
  dream?: Dream;
  existingGoals: Goal[];
  existingSteps: VisionStep[];
}) {
  const helpersFor = (key: string) => (content.helpers ?? []).filter((helper) => helper.linkKey === key);
  const saved = <Chip size="small" variant="outlined" label={tr('Already in your plan')} sx={{ ml: 0.5 }} />;
  const date = (value?: string | null) => (value ? ` · ${day(value)}` : '');
  return (
    <Box component="section" aria-label={tr('Your plan')}
      sx={{ p: 1.5, border: 1, borderColor: 'divider', borderRadius: 'var(--style-radius-control)' }}>
      <Typography variant="subtitle2">{dream ? `${tr('Dream')}: ${dream.title}${date(dream.targetDate)}` : tr('Your plan')}</Typography>
      <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
        {content.goals.map((goal) => {
          const savedGoal = goal.existingId != null ? existingGoals.find((item) => item.id === goal.existingId) : undefined;
          return (
            <Typography component="li" variant="body2" key={goal.key} sx={{ mt: 0.5 }}>
              <strong>{goal.title || savedGoal?.title || tr('Untitled')}</strong>{date(goal.targetDate ?? savedGoal?.targetDate)}
              {goal.existingId != null && saved}
              <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
                {goal.steps.map((step) => {
                  const savedStep = step.existingId != null ? existingSteps.find((item) => item.id === step.existingId) : undefined;
                  return (
                    <Typography component="li" variant="body2" key={step.key}>
                      {step.title || savedStep?.title || tr('Untitled')}{date(step.targetDate ?? savedStep?.targetDate)}
                      {step.existingId != null && saved}
                      {acceptedGaps(step).map((gap) => (
                        <Typography variant="body2" color="text.secondary" component="span" sx={{ display: 'block' }} key={gap.key}>
                          {[gapLine(gap), gap.note].filter(Boolean).join(' · ')}
                        </Typography>
                      ))}
                      {helpersFor(step.key).map((helper) => ` · ${tr('Helper')}: ${helper.partnerName || helper.name || helper.role}`).join('')}
                      {step.tasks.length > 0 && (
                        <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
                          {step.tasks.map((task) => (
                            <Typography component="li" variant="body2" key={task.key} color="text.secondary">
                              {task.title || tr('Untitled')}{date(task.dueDate)} · {task.owner || tr('No owner')}
                              {task.status && task.status !== 'NOT_STARTED' ? ` · ${workStatusLabels[task.status]}` : ''}
                            </Typography>
                          ))}
                        </Box>
                      )}
                    </Typography>
                  );
                })}
              </Box>
            </Typography>
          );
        })}
      </Box>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>{rhythmWords(content.reviewRhythm)}</Typography>
    </Box>
  );
}
