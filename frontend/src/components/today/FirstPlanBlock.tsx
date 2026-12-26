import { useNavigate } from 'react-router';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { tr } from '../../i18n/translate';
import { guidePath } from '../../utils/planChain';
import { Button } from '../common/Button';
import { PLAN_LINES, type FirstPlan, type PlanLine } from './firstPlan';

const LINE: Record<PlanLine, string> = { dream: 'Your dream', goals: 'Goals', steps: 'Steps', task: 'Your first task' };
/** The next line, and the stage of Build my plan it opens at. */
const NEXT: Record<Exclude<PlanLine, 'dream'>, { label: string; stage: string }> = {
  goals: { label: 'Add goals', stage: 'GOALS' },
  steps: { label: 'Add steps', stage: 'STEPS' },
  task: { label: 'Add my first task', stage: 'TASKS' },
};

/** V99 (FR-99-12): the first thing a new person sees on Today. */
function Welcome({ onHide }: Readonly<{ onHide: () => void }>) {
  const navigate = useNavigate();
  return (
    <>
      <Typography id="first-plan-heading" variant="h6" component="h2">{tr("Welcome. Let's turn one dream into a plan.")}</Typography>
      <Typography variant="body2" color="text.secondary">
        {tr('VMS turns a dream into goals, steps and small tasks, and shows you each day what to do next.')}
      </Typography>
      <Box component="ol" className="first-plan-steps">
        <li>{tr('Choose a part of your life')}</li>
        <li>{tr('Describe the dream')}</li>
        <li>{tr('Add goals and first tasks')}</li>
      </Box>
      <div className="row-actions">
        <Button type="button" onClick={() => navigate(guidePath())}>{tr('Start my first dream')}</Button>
        <Button type="button" variant="text" onClick={onHide}>{tr('Hide')}</Button>
      </div>
    </>
  );
}

/** V99 (FR-99-14): what the plan has, and the way to the first thing it does not have. */
function YourFirstPlan({ plan, onHide }: Readonly<{ plan: Extract<FirstPlan, { state: 'building' }>; onHide: () => void }>) {
  const navigate = useNavigate();
  const next = NEXT[(['goals', 'steps', 'task'] as const).find((line) => !plan.done[line]) ?? 'task'];
  return (
    <>
      <Typography id="first-plan-heading" variant="h6" component="h2">{tr('Your first plan')}</Typography>
      <Box component="ul" className="first-plan-steps first-plan-steps--ticks">
        {PLAN_LINES.map((line) => (
          <li key={line} className={plan.done[line] ? 'first-plan-done' : undefined}>
            <span aria-hidden="true">{plan.done[line] ? '✓' : '○'}</span> {tr(LINE[line])}
            <span className="sr-only"> {plan.done[line] ? tr('Done') : tr('Not done')}</span>
          </li>
        ))}
      </Box>
      <div className="row-actions">
        <Button type="button" onClick={() => navigate(`/dreams/${plan.dreamId}/build?stage=${next.stage}`)}>{tr(next.label)}</Button>
        <Button type="button" variant="text" onClick={onHide}>{tr('Hide')}</Button>
      </div>
    </>
  );
}

/** V99 (FR-99-12 to FR-99-15): the one block for a new person, at the top of Today until the first task exists. */
export function FirstPlanBlock({ plan, onHide }: Readonly<{ plan: FirstPlan; onHide: () => void }>) {
  if (plan.state !== 'new' && plan.state !== 'building') return null;
  return (
    <Card component="section" aria-labelledby="first-plan-heading">
      <CardContent>
        <Stack spacing={1.5}>
          {plan.state === 'new' ? <Welcome onHide={onHide} /> : <YourFirstPlan plan={plan} onHide={onHide} />}
        </Stack>
      </CardContent>
    </Card>
  );
}
