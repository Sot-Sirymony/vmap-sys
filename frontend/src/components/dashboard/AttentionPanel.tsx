import { Link } from 'react-router';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import { semanticTints } from '../../theme';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Ban, CheckCircle2, CircleAlert, GitBranch, MapPinOff, Rocket, TrendingDown } from 'lucide-react';
import { DreamsIcon, GoalsIcon, ObstaclesIcon } from '../common/concept-icons';
import type { LucideIcon } from 'lucide-react';
import type { DashboardAttention, DashboardSignals } from '../../types/vision';
import { tr } from '../../i18n/translate';
import { ICON_SIZE } from '../../design/sizes';
import { hiddenText } from './planSignals';

type Finding = {
  key: string;
  icon: LucideIcon;
  count: number;
  title: string;
  // Why this is a dead end, in the user's terms — not "rule violated" but what
  // it costs them.
  why: string;
  to: string;
  action: string;
};

// Appends the dashboard's vision-area scope so the target page shows the same
// rows the finding counted; without a scope the link keeps only its own filter.
function scoped(base: string, visionAreaId?: string) {
  if (!visionAreaId) {
    return base;
  }
  return `${base}${base.includes('?') ? '&' : '?'}visionAreaId=${visionAreaId}`;
}

function buildFindings(attention: DashboardAttention, signals?: DashboardSignals, visionAreaId?: string): Finding[] {
  // Ranked: hard blockers first, structural gaps after. Plain time pressure
  // (overdue / due soon) is NOT repeated here — the Task pressure tiles above
  // already carry those counts with the same links; this panel holds only the
  // findings that need a structural fix, not just work.
  const findings: Finding[] = [
    {
      // V102 (FR-102-14): "Your map holds together" never shows beside one of these two.
      key: 'critical-obstacles',
      icon: ObstaclesIcon,
      count: signals?.criticalObstacles.length ?? 0,
      title: tr('Open critical obstacles'),
      why: tr('Work under them cannot be finished until they are solved.'),
      to: '/obstacles?severity=CRITICAL',
      action: tr('Solve them'),
    },
    {
      key: 'goals-off-track',
      icon: GoalsIcon,
      count: signals?.goalsOffTrack ?? 0,
      title: tr('Goals off track'),
      why: tr('A goal past its target date, or with a blocked task or a critical obstacle.'),
      to: visionAreaId ? `/vision-map/report?areaId=${visionAreaId}` : '/vision-map/report',
      action: tr('See why'),
    },
    {
      key: 'blocked-no-partner',
      icon: Ban,
      count: attention.blockedTasksWithoutPartner.length,
      title: tr('Blocked tasks with no partner'),
      why: 'Nothing is lined up to unblock these. They will stay stuck until someone helps.',
      to: scoped('/tasks?status=BLOCKED', visionAreaId),
      action: tr('Find a partner'),
    },
    {
      // V17 BL-FR-07: a blocker on a dream or goal can't be acted on; it belongs on a step.
      key: 'unplaced-obstacles',
      icon: MapPinOff,
      count: attention.unplacedObstacleCount ?? 0,
      title: tr('Blockers not on a step yet'),
      why: 'A blocker on a whole dream or goal has no clear next action. Put it on the step it holds up.',
      to: '/obstacles?placement=unplaced',
      action: tr('Move to a step'),
    },
    {
      key: 'complex-no-tasks',
      icon: GitBranch,
      count: attention.complexStepsWithoutTasks.length,
      title: tr('Complex steps with no tasks'),
      why: 'A step marked complex has nothing to actually do. There is no first action to take.',
      to: scoped('/steps?complex=true', visionAreaId),
      action: tr('Break into tasks'),
    },
    {
      key: 'dreams-no-goals',
      icon: DreamsIcon,
      count: attention.dreamsWithoutGoals.length,
      title: tr('Dreams with no goals'),
      why: 'A dream with no goals is still a wish — nothing can be executed on it.',
      to: scoped('/dreams', visionAreaId),
      action: tr('Add goals'),
    },
    {
      key: 'goals-no-steps',
      icon: GoalsIcon,
      count: attention.goalsWithoutSteps.length,
      title: tr('Goals with no steps'),
      why: 'This goal has no path to it yet.',
      to: scoped('/goals', visionAreaId),
      action: tr('Add steps'),
    },
    {
      key: 'starved-areas',
      icon: TrendingDown,
      count: (attention.starvedVisionAreas ?? []).length,
      title: tr('Vision Areas being starved'),
      why: 'Active goals here, but nothing has moved in two weeks while other areas did. Give it attention this week, or pause it on purpose.',
      // One starved area → straight to its dreams; several → the areas list.
      to: (attention.starvedVisionAreas ?? []).length === 1
        ? `/dreams?visionAreaId=${attention.starvedVisionAreas[0].id}`
        : '/vision-areas',
      action: tr('Give it attention'),
    },
    {
      key: 'moonshot-inactive',
      icon: Rocket,
      count: (attention.inactiveMoonshotGoals ?? []).length,
      title: tr('Moonshots not started'),
      why: 'Ambition going stale — start the first step, or consciously revise the goal.',
      to: scoped('/goals?moonshot=true', visionAreaId),
      action: tr('Start or revise'),
    },
    {
      key: 'moonshot-dream-inactive',
      icon: Rocket,
      count: (attention.inactiveMoonshotDreams ?? []).length,
      title: tr('Moonshot dreams still an idea'),
      why: 'A moonshot that never left the idea stage is ambition going stale — promote it to active, or consciously revise it.',
      to: scoped('/dreams?moonshot=true', visionAreaId),
      action: tr('Start or revise'),
    },
  ];

  return findings.filter((finding) => finding.count > 0);
}

/**
 * The method's own rules, checked against the user's records. This is the one
 * part of the dashboard that tells the user what to *do* rather than what is —
 * so it disappears entirely when there is nothing to fix, rather than sitting
 * there as a permanent scold.
 */
export function AttentionPanel({ attention, signals, visionAreaId }: Readonly<{ attention: DashboardAttention | undefined; signals?: DashboardSignals; visionAreaId?: string }>) {
  if (!attention) {
    return null;
  }

  const findings = buildFindings(attention, signals, visionAreaId);
  // V102.1 (BRD 6.4): hidden trouble is counted, not named, and the map is not called clear over it.
  const hidden = Math.max(attention.hiddenNeedingAttention ?? 0, signals?.hiddenCriticalObstacles ?? 0);
  const hiddenLine = hidden > 0 && (
    <Typography variant="body2" color="text.secondary" sx={{ pt: 1.5 }}>
      {hiddenText(hidden)}
    </Typography>
  );

  if (findings.length === 0 && hidden > 0) {
    return <Card><CardContent>{hiddenLine}</CardContent></Card>;
  }

  if (findings.length === 0) {
    return (
      <Card>
        <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 1.5, py: 2.5 }}>
          <Box sx={{ color: semanticTints.positive.fg, display: 'flex' }}>
            <CheckCircle2 size={ICON_SIZE.nav} />
          </Box>
          <Box>
            <Typography variant="body2" sx={{ fontWeight: 600 }}>{tr('Your map holds together')}</Typography>
            <Typography variant="caption" color="text.secondary">
              {tr('Every dream has goals, every goal has steps, every complex step has tasks, and nothing is blocked without someone to unblock it.')}
            </Typography>
          </Box>
        </CardContent>
      </Card>
    );
  }

  return (
    // The comp marks this panel with a warning rail down the left edge — the
    // one card on the page that asks for action rather than reporting state.
    <Card sx={{ position: 'relative', overflow: 'hidden' }}>
      <Box aria-hidden sx={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 4, bgcolor: semanticTints.warning.fg, opacity: 0.35 }} />
      <CardHeader
        avatar={
          <Box sx={{ color: semanticTints.warning.fg, display: 'flex' }}>
            <CircleAlert size={ICON_SIZE.bar} />
          </Box>
        }
        title={tr('Needs your attention')}
        subheader={tr('Places where the map has a dead end — nothing below can move until these are fixed')}
      />
      <CardContent sx={{ pt: 0 }}>
        <Stack divider={<Box sx={{ borderTop: '1px solid', borderColor: 'divider' }} />}>
          {findings.map((finding) => (
            <Stack
              key={finding.key}
              component={Link}
              to={finding.to}
              direction="row"
              sx={{
                alignItems: 'center',
                gap: 2,
                py: 2,
                textDecoration: 'none',
                color: 'inherit',
                '&:hover .attention-action': { textDecoration: 'underline' },
              }}
            >
              <Box
                sx={{
                  width: 40,
                  height: 40,
                  borderRadius: 'var(--radius-md)',
                  flexShrink: 0,
                  display: 'grid',
                  placeItems: 'center',
                  bgcolor: semanticTints.warning.bg,
                  color: semanticTints.warning.fg,
                }}
              >
                <finding.icon size={ICON_SIZE.bar} />
              </Box>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Stack direction="row" sx={{ alignItems: 'center', gap: 1 }}>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>{finding.title}</Typography>
                  <Chip
                    size="small"
                    label={tr(finding.count === 1 ? tr('1 issue') : '{count} issues', { count: finding.count })}
                    sx={{ height: 20, fontWeight: 700, fontSize: 'var(--font-caption)' }}
                  />
                </Stack>
                <Typography variant="caption" color="text.secondary">{finding.why}</Typography>
              </Box>
              <Typography
                className="attention-action"
                variant="body2"
                sx={{ color: 'primary.main', fontWeight: 600, flexShrink: 0 }}
              >
                {finding.action}
              </Typography>
            </Stack>
          ))}
        </Stack>
        {hiddenLine}
      </CardContent>
    </Card>
  );
}
