import { useMemo, useState, type ReactNode } from 'react';
import { ChartGantt, List as ListIcon } from 'lucide-react';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import Stack from '@mui/material/Stack';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { ICON_SIZE } from '../../design/sizes';
import { formatDate, formatDateTime } from '../../i18n/formatDate';
import { tr } from '../../i18n/translate';
import type { Dream, Goal, SharedPlan, VisionStep } from '../../types/vision';
import { workStatusLabels } from '../../utils/enumLabels';
import { buildDreamTimeline, defaultExpanded } from '../../utils/timeline';
import { ProgressBar } from '../common/ProgressBar';
import { StatusBadge } from '../common/StatusBadge';
import { TimelineView } from './VisionMapTimeline';
import './SharedPlan.css';

/** FR-108-26: a shared plan is read at any time, so every date has its year. A date-only value is a calendar day in local time. */
function day(isoDate: string) {
  return formatDate(new Date(isoDate.length === 10 ? `${isoDate}T00:00:00` : isoDate), { year: true });
}

/**
 * V16 (TL-FR-48): the shared plan as timeline records. A share carries no ids,
 * codes or start dates, so ids are made up here and every start is worked out;
 * nothing beyond what the list already shows is revealed.
 */
function sharedPlanTimeline(plan: SharedPlan) {
  const dream = {
    id: 1, code: '', visionAreaId: 0, title: plan.dreamTitle, targetDate: plan.targetDate ?? undefined, status: 'ACTIVE',
    priority: 'MEDIUM', scheduleOverrun: false, archived: false, commitmentStartDate: null,
  } as unknown as Dream;
  const goals: Goal[] = [];
  const steps: VisionStep[] = [];
  plan.goals.forEach((goal, goalIndex) => {
    const goalId = goalIndex + 1;
    goals.push({
      id: goalId, code: '', dreamId: 1, title: goal.title, targetDate: goal.targetDate ?? undefined, status: goal.status,
      priority: 'MEDIUM', progressPercent: goal.progressPercent, sortOrder: goalIndex, scheduleOverrun: false, archived: false,
    } as unknown as Goal);
    goal.steps.forEach((step, stepIndex) => {
      steps.push({
        id: goalId * 1000 + stepIndex, code: '', goalId, title: step.title, targetDate: step.targetDate ?? undefined, status: step.status,
        sequenceNumber: stepIndex + 1, priority: 'MEDIUM', progressPercent: step.status === 'COMPLETED' ? 100 : 0, owner: '', archived: false,
      } as unknown as VisionStep);
    });
  });
  return buildDreamTimeline(dream, goals, steps, []);
}

/** FR-108-25: whose day this is, and how long the link works. */
function readOnlyLine(plan: SharedPlan) {
  return [
    tr('Read only'),
    plan.asOf && tr('as of {time}', { time: formatDateTime(new Date(plan.asOf)) }),
    plan.expiresAt && tr('this link works until {date}', { date: day(plan.expiresAt) }),
  ].filter(Boolean).join(' · ');
}

/**
 * V108 (FR-108-19, FR-108-24 to FR-108-29): a shared plan as its reader sees
 * it. The page of the link and "What they will see" both use it, so the
 * preview cannot say something else than the page.
 */
export function SharedPlanView({ plan, titleLevel = 'h1', action }: Readonly<{
  plan: SharedPlan;
  /** h3 inside a window, which has its own title. */
  titleLevel?: 'h1' | 'h3';
  /** Beside the title, such as Print. */
  action?: ReactNode;
}>) {
  const [view, setView] = useState<'list' | 'timeline'>('list');
  const timeline = useMemo(() => sharedPlanTimeline(plan), [plan]);
  const goalLevel = titleLevel === 'h1' ? 'h2' : 'h4';

  return (
    <Stack spacing={2} className="shared-plan">
      <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-start', flexWrap: 'wrap' }}>
        <Box sx={{ flex: '1 1 260px', minWidth: 0, overflowWrap: 'anywhere' }}>
          <Typography variant="overline" color="text.secondary">
            {tr('{name} shared this plan with you', { name: plan.ownerFirstName })}
          </Typography>
          <Typography variant="h4" component={titleLevel}>{plan.dreamTitle}</Typography>
          <Typography variant="body2" color="text.secondary">{readOnlyLine(plan)}</Typography>
          {plan.dreamDescription && <Typography variant="body1" sx={{ mt: 1 }}>{plan.dreamDescription}</Typography>}
        </Box>
        {action}
      </Box>
      {plan.message && (
        <Card>
          <CardHeader title={tr('How you can help')} subheader={plan.partnerName ?? undefined} />
          <CardContent sx={{ display: 'grid', gap: 1 }}>
            <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{plan.message}</Typography>
            <Typography variant="body2" color="text.secondary">
              {tr('Answer {name} in the way you got this link.', { name: plan.ownerFirstName })}
            </Typography>
          </CardContent>
        </Card>
      )}
      <Card>
        <CardContent>
          <Stack spacing={1}>
            {plan.successDefinition && (
              <Typography variant="body2">{tr('Success looks like: {text}', { text: plan.successDefinition })}</Typography>
            )}
            {plan.targetDate && (
              <Typography variant="body2">{tr('Target date: {date}', { date: day(plan.targetDate) })}</Typography>
            )}
            <Typography variant="body2">{tr('Progress: {percent}%', { percent: Math.round(plan.progressPercent) })}</Typography>
            <ProgressBar value={plan.progressPercent} />
          </Stack>
        </CardContent>
      </Card>
      <Card>
        <CardHeader
          title={tr('Goals and steps')}
          sx={{ flexWrap: 'wrap', gap: 1 }}
          action={plan.goals.length > 0 && (
            <ToggleButtonGroup
              className="no-print"
              size="small"
              exclusive
              value={view}
              onChange={(_, next: 'list' | 'timeline' | null) => next && setView(next)}
              aria-label={tr('How to show the plan')}
              sx={{ '& .MuiToggleButton-root': { minHeight: 44 } }}
            >
              <ToggleButton value="list"><ListIcon size={ICON_SIZE.control} aria-hidden="true" style={{ marginRight: 6 }} />{tr('List')}</ToggleButton>
              <ToggleButton value="timeline"><ChartGantt size={ICON_SIZE.control} aria-hidden="true" style={{ marginRight: 6 }} />{tr('Timeline')}</ToggleButton>
            </ToggleButtonGroup>
          )}
        />
        <CardContent>
          {view === 'timeline' && (
            <div className="no-print">
              <TimelineView
                timeline={timeline}
                label={tr('Timeline of {title}', { title: plan.dreamTitle })}
                initialExpanded={new Set([...defaultExpanded(timeline.rows), ...timeline.rows.filter((row) => row.kind === 'step').map((row) => row.key)])}
                onOpen={() => undefined}
                readOnly
              />
            </div>
          )}
          {/* FR-108-29: paper always gets the list with all goals. */}
          <div className={view === 'timeline' ? 'shared-plan__paper-only' : undefined}>
            {plan.goals.length === 0 && <Typography variant="body2">{tr('No goals yet.')}</Typography>}
            <Stack spacing={2}>
              {plan.goals.map((goal, goalIndex) => (
                <Box key={goalIndex} className="shared-plan__goal">
                  <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
                    <Typography variant="subtitle1" component={goalLevel} sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>{goal.title}</Typography>
                    <StatusBadge status={goal.status} />
                    {goal.targetDate && <Typography variant="caption" color="text.secondary">{day(goal.targetDate)}</Typography>}
                  </Box>
                  <Box sx={{ my: 0.5 }}><ProgressBar value={goal.progressPercent} /></Box>
                  <Box component="ol" sx={{ pl: 3, my: 0.5, overflowWrap: 'anywhere' }}>
                    {goal.steps.map((step, stepIndex) => (
                      <li key={stepIndex}>
                        <Typography variant="body2">
                          {[step.title, step.targetDate && day(step.targetDate), workStatusLabels[step.status]].filter(Boolean).join(' · ')}
                        </Typography>
                      </li>
                    ))}
                  </Box>
                </Box>
              ))}
            </Stack>
          </div>
        </CardContent>
      </Card>
      <Typography variant="caption" color="text.secondary">
        {tr('Vision Map helps people turn a dream into goals, steps and dates, and share the plan with those who can help.')}
      </Typography>
    </Stack>
  );
}
