import { Ban, Clock, GitBranch, MapPinOff, Rocket, TrendingDown, type LucideIcon } from 'lucide-react';
import { tr } from '../../i18n/translate';
import type { DashboardAttention, DashboardSignals } from '../../types/vision';
import { DreamsIcon, GoalsIcon, ObstaclesIcon } from '../common/concept-icons';

export type Finding = {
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

export function planFindings(attention: DashboardAttention, signals?: DashboardSignals, visionAreaId?: string): Finding[] {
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
      why: tr('Nothing is lined up to unblock these. They will stay stuck until someone helps.'),
      to: scoped('/tasks?status=BLOCKED', visionAreaId),
      action: tr('Find a partner'),
    },
    {
      // V17 BL-FR-07: a blocker on a dream or goal can't be acted on; it belongs on a step.
      key: 'unplaced-obstacles',
      icon: MapPinOff,
      count: attention.unplacedObstacleCount ?? 0,
      title: tr('Blockers not on a step yet'),
      why: tr('A blocker on a whole dream or goal has no clear next action. Put it on the step it holds up.'),
      to: '/obstacles?placement=unplaced',
      action: tr('Move to a step'),
    },
    {
      key: 'complex-no-tasks',
      icon: GitBranch,
      count: attention.complexStepsWithoutTasks.length,
      title: tr('Complex steps with no tasks'),
      why: tr('A step marked complex has nothing to actually do. There is no first action to take.'),
      to: scoped('/steps?complex=true', visionAreaId),
      action: tr('Break into tasks'),
    },
    {
      key: 'dreams-no-goals',
      icon: DreamsIcon,
      count: attention.dreamsWithoutGoals.length,
      title: tr('Dreams with no goals'),
      why: tr('A dream with no goals is still a wish — nothing can be executed on it.'),
      to: scoped('/dreams', visionAreaId),
      action: tr('Add goals'),
    },
    {
      key: 'goals-no-steps',
      icon: GoalsIcon,
      count: attention.goalsWithoutSteps.length,
      title: tr('Goals with no steps'),
      why: tr('This goal has no path to it yet.'),
      to: scoped('/goals', visionAreaId),
      action: tr('Add steps'),
    },
    {
      key: 'starved-areas',
      icon: TrendingDown,
      count: (attention.starvedVisionAreas ?? []).length,
      title: tr('Vision Areas being starved'),
      why: tr('Active goals here, but nothing has moved in two weeks while other areas did. Give it attention this week, or pause it on purpose.'),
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
      why: tr('Ambition going stale — start the first step, or consciously revise the goal.'),
      to: scoped('/goals?moonshot=true', visionAreaId),
      action: tr('Start or revise'),
    },
    {
      key: 'moonshot-dream-inactive',
      icon: Rocket,
      count: (attention.inactiveMoonshotDreams ?? []).length,
      title: tr('Moonshot dreams still an idea'),
      why: tr('A moonshot that never left the idea stage is ambition going stale — promote it to active, or consciously revise it.'),
      to: scoped('/dreams?moonshot=true', visionAreaId),
      action: tr('Start or revise'),
    },
  ];

  return findings.filter((finding) => finding.count > 0);
}

export type AttentionLine = { key: string; icon: LucideIcon; text: string; detail?: string; to: string; action: string };

export type AttentionFacts = {
  attention: DashboardAttention | undefined;
  signals?: DashboardSignals;
  visionAreaId?: string;
  overdueTasks: number;
  lateLink: string;
  blockedLink: string;
};

/** V102 (FR-102-17): how many lines Needs attention may have. */
export const ATTENTION_LINES = 3;

const named = (items: Array<{ title: string; reason: string | null }>) => items.map((item) => (item.reason ? `${item.title}: ${item.reason}` : item.title)).join(', ');

/** V102 (FR-102-17): the most serious first: critical obstacles, blocked work, late work, then gaps in the plan. */
export function attentionLines({ attention, signals, visionAreaId, overdueTasks, lateLink, blockedLink }: AttentionFacts): AttentionLine[] {
  const lines: AttentionLine[] = [];
  const critical = signals?.criticalObstacles ?? [];
  if (critical.length > 0) {
    lines.push({
      key: 'critical', icon: ObstaclesIcon, text: tr('{n} open critical obstacle(s)', { n: critical.length }),
      detail: critical.map((item) => item.title).join(', '), to: '/obstacles?severity=CRITICAL', action: tr('Solve them'),
    });
  }
  if (signals && signals.blocked > 0) {
    lines.push({
      key: 'blocked', icon: Ban, text: tr('{n} blocked', { n: signals.blocked }),
      detail: named([...signals.blockedSteps, ...signals.blockedTasks]), to: blockedLink, action: tr('See why'),
    });
  }
  if (overdueTasks > 0) {
    lines.push({ key: 'late', icon: Clock, text: tr('{n} late task(s)', { n: overdueTasks }), to: lateLink, action: tr('Open the list') });
  }
  const said = new Set(['critical-obstacles', ...(signals ? ['blocked-no-partner'] : [])]);
  const gaps = attention ? planFindings(attention, signals, visionAreaId).filter((finding) => !said.has(finding.key)) : [];
  for (const { key, icon, title, count, to, action } of gaps) {
    lines.push({ key, icon, text: `${title}: ${count}`, to, action });
  }
  return lines.slice(0, ATTENTION_LINES);
}
