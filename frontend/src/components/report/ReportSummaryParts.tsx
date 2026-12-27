/**
 * V50: the pieces of the Management Report's Summary (V18, V19), arranged
 * in briefing order by ReportSummary.
 */
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import {
  ArrowDown, ArrowUp, ChartColumn, CircleCheck, CircleDashed, CircleX, ListChecks, Minus, TriangleAlert, type LucideIcon,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import './health.css';
import './report.css';
import { Link } from 'react-router';
import type { ManagementReport, Priority, ReportHealth, ReportHealthReason } from '../../types/vision';
import {
  ATTENTION_LABELS, CHANGE_LABELS, HEALTH_LABELS, REMOVED_REASON_LABELS, attentionLink, changeValue, healthReasonText, periodLabel,
  reportDate, signed,
} from '../../utils/managementReport';
import type { ReportComparison } from '../../types/vision';
import { Button } from '../common/Button';
import { ReportChartCard } from './ReportCharts';
import { surface } from '../../design/surface';
import { priorityLabels } from '../../utils/enumLabels';
import { formatDateRange } from '../../i18n/formatDate';
import { tr } from '../../i18n/translate';
import { ICON_SIZE } from '../../design/sizes';

/** V125 FR-125-36: the icon and colours of each health, the same in badges, the table and the bars. */
export const HEALTH_LOOK: Record<ReportHealth, { icon: LucideIcon; bg: string; fg: string; fill: string }> = {
  RED: { icon: CircleX, bg: 'var(--health-off-bg)', fg: 'var(--health-off-fg)', fill: 'var(--health-off)' },
  AMBER: { icon: TriangleAlert, bg: 'var(--health-risk-bg)', fg: 'var(--health-risk-fg)', fill: 'var(--health-risk)' },
  DONE_OPEN_WORK: { icon: CircleDashed, bg: 'var(--health-open-bg)', fg: 'var(--health-open-fg)', fill: 'var(--health-open)' },
  GREEN: { icon: CircleCheck, bg: 'var(--health-on-bg)', fg: 'var(--health-on-fg)', fill: 'var(--health-on)' },
  DONE: { icon: ListChecks, bg: 'var(--health-done-bg)', fg: 'var(--health-done-fg)', fill: 'var(--health-done)' },
};

export const HEALTH_RANK: Record<ReportHealth, number> = { RED: 0, AMBER: 1, DONE_OPEN_WORK: 2, GREEN: 3, DONE: 4 };

/** MR-FR-11, MR-NFR-07: health as an icon and a text label, never colour alone. */
export function HealthBadge({ health }: Readonly<{ health: ReportHealth }>) {
  const { icon: Icon, bg, fg } = HEALTH_LOOK[health];
  return (
    <Box component="span" className="health-badge" data-health={health} sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5,
      px: 1, py: 0.25, borderRadius: 'var(--radius-pill)', fontSize: 'var(--font-caption)', fontWeight: 600, whiteSpace: 'nowrap',
      bgcolor: bg, color: fg }}>
      <Icon size={ICON_SIZE.inline} aria-hidden="true" />
      <span>{tr(HEALTH_LABELS[health])}</span>
    </Box>
  );
}

/**
 * V19 RM-FR-01: the badge with the rules that set it, in a tooltip and as a
 * short line under it, so the reason can be read without hovering.
 */
export function HealthWithReasons({ health, reasons }: Readonly<{ health: ReportHealth; reasons: ReportHealthReason[] }>) {
  const words = reasons.map(healthReasonText);
  return (
    <Box sx={{ display: 'grid', gap: 0.25 }}>
      <Tooltip title={words.join(' · ')}>
        <Box component="span" sx={{ width: 'fit-content' }}><HealthBadge health={health} /></Box>
      </Tooltip>
      {words.length > 0 && (
        <Typography variant="caption" color="text.secondary">{words.join(' · ')}</Typography>
      )}
    </Box>
  );
}

/** V125: the title of a report card, with what belongs to it at the right end. */
export function ReportCardHead({ title, line, children }: Readonly<{ title: string; line?: string; children?: ReactNode }>) {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1, flexWrap: 'wrap', mb: 1 }}>
      <Box sx={{ minWidth: 0 }}>
        <Typography component="h3" sx={{ fontSize: 'var(--font-body)', fontWeight: 600, m: 0 }}>{title}</Typography>
        {line && <Typography component="p" sx={{ fontSize: 'var(--font-meta)', color: 'var(--text-secondary)', m: 0 }}>{line}</Typography>}
      </Box>
      {children}
    </Box>
  );
}

/**
 * V19 RM-FR-07 to RM-FR-09, V125 FR-125-21, FR-125-22: what happened in the period, named after it, with a note when a
 * figure cannot cover a past period, and the button that opens the charts below.
 */
export function PeriodCard({ report, chartsId, chartsOpen, onCharts }: Readonly<{
  report: ManagementReport;
  chartsId: string;
  chartsOpen: boolean;
  onCharts: () => void;
}>) {
  const { period, periodFigures: figures } = report;
  const gained = Number(figures.progressGained);
  const items = [
    { label: tr('Tasks completed'), value: figures.tasksCompleted },
    { label: tr('Progress gained'), value: tr('+{points} points', { points: figures.progressGained }), good: gained > 0 },
    { label: tr('Blockers opened'), value: figures.blockersOpened },
    { label: tr('Blockers closed'), value: figures.blockersClosed },
    { label: tr('Tasks that became overdue'), value: figures.tasksBecameOverdue },
  ];
  const dates = formatDateRange(period.from, period.to);
  return (
    <Box component="section" aria-label={tr('This period')} className="report-block" sx={surface('card')}>
      <ReportCardHead title={period.kind === 'CUSTOM' ? dates : `${periodLabel(period)} · ${dates}`}>
        <Box className="no-print">
          <Button variant="secondary" aria-expanded={chartsOpen} aria-controls={chartsOpen ? chartsId : undefined} onClick={onCharts}
            startIcon={<ChartColumn size={ICON_SIZE.control} aria-hidden="true" />}>
            {chartsOpen ? tr('Hide charts') : tr('Charts')}
          </Button>
        </Box>
      </ReportCardHead>
      <dl className="report-period">
        {items.map((item) => (
          <div key={item.label}>
            <Typography component="dt" sx={{ fontSize: 'var(--font-meta)', color: 'var(--text-secondary)' }}>{item.label}</Typography>
            <Typography component="dd" sx={{ m: 0, fontSize: 'var(--font-title-panel)', fontWeight: 700, fontVariantNumeric: 'tabular-nums',
              color: item.good ? 'var(--health-on-fg)' : 'inherit' }}>
              {item.value}
            </Typography>
          </div>
        ))}
      </dl>
      {period.statusAsOfToday && (
        <Alert severity="info" sx={{ mt: 1.5 }}>
          {tr('Status figures are as of today; period figures cover {from} to {to}.', { from: reportDate(period.from), to: reportDate(period.to) })}
        </Alert>
      )}
      {period.closedBeforeRecording && (
        <Typography component="p" sx={{ m: 0, mt: 1, fontSize: 'var(--font-meta)', color: 'var(--text-secondary)' }}>
          {tr('This period starts before the app recorded when blockers were closed, so older ones count on the day they were last changed.')}
        </Typography>
      )}
    </Box>
  );
}

/** RM-FR-35: the What changed card shows this many lines; the rest are counted. */
const MAX_CHANGES_SHOWN = 15;

/**
 * RM-FR-33, RM-NFR-09: a headline change as an arrow and signed text, with
 * the change in words for screen readers ("2 fewer overdue tasks").
 */
export function ChangeLine({ value, words }: Readonly<{ value: number; words: string }>) {
  const Icon = value > 0 ? ArrowUp : value < 0 ? ArrowDown : Minus;
  return (
    <Typography variant="caption" color="text.secondary" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.25 }}>
      <Icon size={ICON_SIZE.inline} aria-hidden="true" />
      <span aria-hidden="true">{signed(value)}</span>
      <Box component="span" sx={visuallyHidden}>{words}</Box>
    </Typography>
  );
}

// Pixel strings, not numbers: in MUI's sx, width: 1 means 100%, which made these labels as wide as their parent.
export const visuallyHidden = {
  position: 'absolute', width: '1px', height: '1px', p: 0, m: '-1px', overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap', border: 0,
} as const;

/**
 * RM-FR-35, RM-FR-36: what changed since the compared report, most important
 * first, up to 15 lines and "and N more" opening the Details tab. Goals no
 * longer in the report are listed with why, when known (RM-FR-34).
 */
export function WhatChangedCard({ comparison, onShowDetails, chooser }: Readonly<{
  comparison: ReportComparison;
  onShowDetails?: () => void;
  /** V125 FR-125-20: Compare with, in the card's head while a comparison is on. */
  chooser?: ReactNode;
}>) {
  const shown = comparison.changes.slice(0, MAX_CHANGES_SHOWN);
  const more = comparison.totalChanges - shown.length;
  return (
    <Box component="section" aria-label={tr('What changed')} className="report-block" sx={surface('card')}>
      <ReportCardHead title={tr('What changed')}
        line={tr('Since {name} ({code}), figures fixed on {date}', { name: comparison.name, code: comparison.code, date: reportDate(comparison.asOf) })}>
        {chooser && <div className="no-print">{chooser}</div>}
      </ReportCardHead>
      <Box sx={{ display: 'grid', gap: 1.5 }}>
        {shown.length === 0 ? (
          <Typography variant="body2">{tr('Nothing changed since the compared report.')}</Typography>
        ) : (
          <Box component="ol" sx={{ m: 0, pl: 3, display: 'grid', gap: 1 }}>
            {shown.map((change) => {
              const before = changeValue(change.kind, change.before);
              const after = changeValue(change.kind, change.after);
              const values = before && after ? `${before} → ${after}` : before || after;
              return (
                <li key={`${change.kind}-${change.itemType}-${change.itemId}`}>
                  <Typography variant="body2" component="span" sx={{ fontWeight: 600 }}>{tr(CHANGE_LABELS[change.kind])}: </Typography>
                  <Typography variant="body2" component="span">
                    {change.title}{change.renamed ? ` ${tr('(renamed)')}` : ''}{values ? ` · ${values}` : ''}
                  </Typography>
                  {change.context && <Typography variant="body2" component="span" color="text.secondary"> · {change.context}</Typography>}
                </li>
              );
            })}
          </Box>
        )}
        {more > 0 && (
          <Box>
            {onShowDetails ? (
              <Button variant="secondary" onClick={onShowDetails}>{tr('and {count} more: see the Details tab', { count: more })}</Button>
            ) : (
              <Typography variant="body2" color="text.secondary">{tr('and {count} more', { count: more })}</Typography>
            )}
          </Box>
        )}
        {comparison.removed.length > 0 && (
          <Box>
            <Typography variant="subtitle2" component="h4">{tr('No longer in this report')}</Typography>
            <Box component="ul" sx={{ m: 0, pl: 3 }}>
              {comparison.removed.map((goal) => (
                <li key={goal.goalId}>
                  <Typography variant="body2" component="span">{goal.title}</Typography>
                  {goal.reason && (
                    <Typography variant="body2" component="span" color="text.secondary"> · {tr(REMOVED_REASON_LABELS[goal.reason])}</Typography>
                  )}
                </li>
              ))}
            </Box>
          </Box>
        )}
      </Box>
    </Box>
  );
}

export type GoalRow = ManagementReport['goals'][number] & { id: number };
type ReportGoal = ManagementReport['goals'][number];
type AttentionItem = ManagementReport['attention'][number];

const PRIORITY_ORDER: readonly Priority[] = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];
const PRIORITY_FILL: Record<Priority, string> = {
  CRITICAL: 'var(--st-declined)', HIGH: 'var(--st-declined)', MEDIUM: 'var(--st-blocked)', LOW: 'var(--primary)',
};

/** A labelled bar row (prototype "bar-row"); the colour repeats what the text already says. */
function BarRow({ label, value, percent, fill }: Readonly<{ label: ReactNode; value: ReactNode; percent: number; fill: string }>) {
  return (
    <Box sx={{ display: 'grid', gap: 0.5 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1, fontSize: 'var(--font-meta)' }}>
        <span>{label}</span><Box component="span" sx={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>{value}</Box>
      </Box>
      <Box sx={{ height: 10, bgcolor: 'var(--surface-sunken)', borderRadius: 'var(--radius-pill)', overflow: 'hidden' }}>
        <Box sx={{ height: '100%', width: `${Math.max(0, Math.min(100, percent))}%`, bgcolor: fill, borderRadius: 'var(--radius-pill)' }} />
      </Box>
    </Box>
  );
}

/** Prototype chart 1: progress by goal, coloured by health, with health in words too. */
export function GoalProgressBars({ goals }: Readonly<{ goals: ReportGoal[] }>) {
  const sorted = [...goals].sort((a, b) => Number(b.progress) - Number(a.progress));
  const high = goals.filter((goal) => Number(goal.progress) >= 70).length;
  const lowest = sorted[sorted.length - 1];
  const summary = lowest
    ? tr('{high} of {total} goal(s) are above 70%; the lowest is {title} at {percent}%.', {
      high, total: goals.length, title: lowest.goalTitle, percent: Math.round(Number(lowest.progress)) })
    : tr('No goals in this scope.');
  return (
    <ReportChartCard title={tr('Progress by goal')} summary={summary} height="auto"
      headers={[tr('Goal'), tr('Progress'), tr('Health')]}
      rows={sorted.map((goal) => ({ label: goal.goalTitle, values: [`${Math.round(Number(goal.progress))}%`, tr(HEALTH_LABELS[goal.health])] }))}>
      <Box sx={{ display: 'grid', gap: 1.25 }}>
        {sorted.map((goal) => (
          <BarRow key={goal.goalId} label={goal.goalTitle} percent={Number(goal.progress)} fill={HEALTH_LOOK[goal.health].fill}
            value={`${Math.round(Number(goal.progress))}% · ${tr(HEALTH_LABELS[goal.health])}`} />
        ))}
      </Box>
    </ReportChartCard>
  );
}

/** Prototype chart 2: open tasks by priority, on track and overdue. */
export function PriorityBars({ report }: Readonly<{ report: ManagementReport }>) {
  const rows = PRIORITY_ORDER
    .map((priority) => report.openTasksByPriority.find((row) => row.priority === priority))
    .filter((row): row is ManagementReport['openTasksByPriority'][number] => Boolean(row) && (row!.onTrack + row!.overdue) > 0);
  const max = Math.max(1, ...rows.map((row) => row.onTrack + row.overdue));
  const overdue = rows.reduce((sum, row) => sum + row.overdue, 0);
  const urgentOverdue = rows.filter((row) => row.priority === 'HIGH' || row.priority === 'CRITICAL').reduce((sum, row) => sum + row.overdue, 0);
  const summary = overdue === 0
    ? tr('No open task is overdue.')
    : tr('{urgent} of {overdue} overdue task(s) are high or critical priority.', { urgent: urgentOverdue, overdue });
  return (
    <ReportChartCard title={tr('Open tasks by priority')} summary={summary} height="auto"
      headers={[tr('Priority'), tr('On track'), tr('Overdue')]}
      rows={rows.map((row) => ({ label: tr(priorityLabels[row.priority]), values: [row.onTrack, row.overdue] }))}>
      <Box sx={{ display: 'grid', gap: 1.25 }}>
        {rows.length === 0 && <Typography variant="body2">{tr('No open tasks.')}</Typography>}
        {rows.map((row) => (
          <BarRow key={row.priority} percent={((row.onTrack + row.overdue) / max) * 100} fill={PRIORITY_FILL[row.priority]}
            value={row.onTrack + row.overdue}
            label={tr('{priority} priority ({onTrack} on track, {overdue} overdue)', {
              priority: tr(priorityLabels[row.priority]), onTrack: row.onTrack, overdue: row.overdue })} />
        ))}
      </Box>
    </ReportChartCard>
  );
}

const listItemSx = {
  display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 1.5, py: 1,
  borderBottom: '1px solid var(--divider)', '&:last-of-type': { borderBottom: 'none', pb: 0 },
} as const;

/** V125 FR-125-14, FR-125-17: this many rows show; the rest is one press away. */
const SHOWN_AT_FIRST = 5;

const cardLinkSx = {
  font: 'inherit', fontSize: 'var(--font-meta)', fontWeight: 600, color: 'var(--primary)', background: 'none', border: 0, px: 0, py: 0.5,
  cursor: 'pointer', textAlign: 'left', '&:hover': { textDecoration: 'underline' },
} as const;

/**
 * V125 FR-125-13 to FR-125-16: each goal with why, and its health as a badge, worst first. At most five; every goal is in
 * Goal details.
 */
export function GoalHealthList({ goals, showDream, onShowAll, onDefinitions }: Readonly<{
  goals: ReportGoal[];
  /** The dream's name stands with the reason when the report covers more than one dream. */
  showDream: boolean;
  onShowAll: () => void;
  onDefinitions: () => void;
}>) {
  const sorted = [...goals].sort((a, b) => HEALTH_RANK[a.health] - HEALTH_RANK[b.health]);
  return (
    <Box component="section" aria-label={tr('Goal health')} className="report-block" sx={surface('card')}>
      <ReportCardHead title={tr('Goal health')}>
        <Box component="button" type="button" className="report-link no-print" sx={cardLinkSx} onClick={onDefinitions}>{tr('Health definitions')}</Box>
      </ReportCardHead>
      {sorted.length === 0 && <Typography variant="body2">{tr('No goals in this scope.')}</Typography>}
      <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
        {sorted.slice(0, SHOWN_AT_FIRST).map((goal) => {
          const reasons = [...(showDream ? [goal.dreamTitle] : []), ...(goal.reasons ?? []).map(healthReasonText)].join(' · ');
          return (
            <Box component="li" key={goal.goalId} sx={listItemSx} data-testid={`goal-health-${goal.goalId}`}>
              <Box sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
                <Typography component="p" sx={{ fontWeight: 600, fontSize: 'var(--font-body)', m: 0 }}>{goal.goalTitle}</Typography>
                {reasons && <Typography component="p" sx={{ fontSize: 'var(--font-meta)', color: 'var(--text-secondary)', m: 0 }}>{reasons}</Typography>}
              </Box>
              <HealthBadge health={goal.health} />
            </Box>
          );
        })}
      </Box>
      {sorted.length > SHOWN_AT_FIRST && (
        <Box component="button" type="button" className="report-link no-print" sx={cardLinkSx} onClick={onShowAll}>
          {tr('Show all {count} goals', { count: sorted.length })}
        </Box>
      )}
    </Box>
  );
}

/** The action word for a "needs attention" item, by where it is fixed. */
function fixWord(item: AttentionItem): string {
  switch (item.itemType) {
    case 'OBSTACLE': return tr('Resolve');
    case 'STEP': return tr('Open step');
    case 'GOAL': return tr('Open goal');
    default: return tr('Open task');
  }
}

/** The record a "needs attention" item opens in the drawer (V47 / V48); a blocker keeps its page link. */
export function attentionRecord(item: AttentionItem): { kind: 'task' | 'step' | 'goal'; id: number } | null {
  if (item.itemType === 'TASK') return { kind: 'task', id: item.itemId };
  if (item.itemType === 'STEP') return { kind: 'step', id: item.itemId };
  if (item.itemType === 'GOAL') return { kind: 'goal', id: item.itemId };
  return null;
}

const fixLinkSx = {
  font: 'inherit', fontSize: 'var(--font-meta)', fontWeight: 600, color: 'var(--primary)', textDecoration: 'none', whiteSpace: 'nowrap',
  display: 'inline-flex', alignItems: 'center', gap: 0.5, minHeight: 24, background: 'none', border: 0, p: 0, cursor: 'pointer',
  '&:hover': { textDecoration: 'underline' },
} as const;

/** The server sends the most urgent items up to this many (ReportRules). */
const MOST_URGENT = 10;

/**
 * V125 FR-125-17, FR-125-18: what needs a person now, most urgent first: what is wrong, where, and a way to fix it. When
 * there is nothing, a green line says so.
 * V50 FR-50-14: a task, step or goal opens in the record drawer, so the report stays open.
 */
export function NeedsAttentionList({ items, onOpenRecord }: Readonly<{
  items: AttentionItem[];
  onOpenRecord?: (kind: 'task' | 'step' | 'goal', id: number) => void;
}>) {
  const [all, setAll] = useState(false);
  return (
    <Box component="section" aria-label={tr('Needs attention')} className="report-block" sx={surface('card')}>
      <ReportCardHead title={tr('Needs attention')} line={items.length >= MOST_URGENT ? tr('The 10 most urgent items') : undefined} />
      {items.length === 0 && (
        <Typography component="p" sx={{ m: 0, display: 'flex', alignItems: 'center', gap: 1, fontSize: 'var(--font-body-sm)', fontWeight: 600,
          color: 'var(--health-on-fg)' }}>
          <CircleCheck size={ICON_SIZE.nav} aria-hidden="true" />{tr('Nothing needs attention right now.')}
        </Typography>
      )}
      <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
        {items.map((item, index) => {
          const record = onOpenRecord ? attentionRecord(item) : null;
          const label = <>{fixWord(item)}<Box component="span" sx={visuallyHidden}>: {item.title}</Box> <span aria-hidden="true">→</span></>;
          return (
            <Box component="li" key={`${item.itemType}-${item.itemId}-${item.kind}`} className="report-more-item"
              hidden={!all && index >= SHOWN_AT_FIRST} sx={listItemSx}>
              <Box sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
                <Typography component="p" sx={{ fontWeight: 600, fontSize: 'var(--font-body)', m: 0 }}>{item.title}</Typography>
                <Typography component="p" sx={{ fontSize: 'var(--font-meta)', color: 'var(--text-secondary)', m: 0 }}>
                  {tr(ATTENTION_LABELS[item.kind])}{item.context ? ` · ${item.context}` : ''}
                </Typography>
              </Box>
              {record && onOpenRecord ? (
                <Box component="button" type="button" className="report-link no-print" sx={fixLinkSx} onClick={() => onOpenRecord(record.kind, record.id)}>{label}</Box>
              ) : (
                <Box component={Link} to={attentionLink(item)} className="report-link no-print" sx={fixLinkSx}>{label}</Box>
              )}
            </Box>
          );
        })}
      </Box>
      {items.length > SHOWN_AT_FIRST && (
        <Box component="button" type="button" className="report-link no-print" aria-expanded={all} sx={cardLinkSx} onClick={() => setAll(!all)}>
          {all ? tr('Show fewer') : tr('Show all {count} items', { count: items.length })}
        </Box>
      )}
    </Box>
  );
}
