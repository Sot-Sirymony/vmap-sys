import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { Ban, CalendarClock, Clock, ShieldAlert, TrendingUp, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import type { ReportFilter } from '../../api/reportApi';
import { ICON_SIZE } from '../../design/sizes';
import { surface } from '../../design/surface';
import { tr } from '../../i18n/translate';
import type { ManagementReport, ObstacleType } from '../../types/vision';
import { obstacleTypeLabels } from '../../utils/enumLabels';
import { blockedTasksLink, changeWords, dueSoonUntil, overdueTasksLink, reportDate } from '../../utils/managementReport';
import { listCounts } from '../../utils/plural';
import { ChangeLine, visuallyHidden } from './ReportSummaryParts';
import './report.css';

/** The progress as a ring. The number stands beside it, so the ring is only a picture (NFR-125-01). */
function Ring({ value }: Readonly<{ value: number }>) {
  const length = 2 * Math.PI * 42;
  const part = Math.min(100, Math.max(0, value)) / 100;
  return (
    <Box component="svg" viewBox="0 0 100 100" aria-hidden="true" data-testid="report-ring" sx={{ width: 68, height: 68, flex: 'none', transform: 'rotate(-90deg)' }}>
      <circle cx="50" cy="50" r="42" fill="none" stroke="var(--surface-sunken)" strokeWidth="12" />
      {part > 0 && (
        <circle cx="50" cy="50" r="42" fill="none" stroke={part === 1 ? 'var(--health-on)' : 'var(--primary)'} strokeWidth="12" strokeLinecap="round"
          strokeDasharray={length} strokeDashoffset={length * (1 - part)} />
      )}
    </Box>
  );
}

/** V125 FR-125-09 to FR-125-12: one key number: an icon, the number, one line below, and its change when compared. */
function KeyNumber({ icon: Icon, label, value, line, alarm = false, to, hint, change, picture }: Readonly<{
  icon: LucideIcon;
  label: string;
  value: ReactNode;
  line: string;
  /** Red, for overdue and blocked work only (FR-125-10). */
  alarm?: boolean;
  /** Opens the list with exactly these rows. */
  to?: string;
  /** What the link does, when the line does not say it. */
  hint?: string;
  change?: ReactNode;
  picture?: ReactNode;
}>) {
  const body = (
    <>
      <Box sx={{ display: 'grid', gap: 0.5, flex: 1, minWidth: 0, alignContent: 'start' }}>
        <Box component="span" sx={{ display: 'flex', alignItems: 'center', gap: 0.75, fontSize: 'var(--font-meta)', color: 'var(--text-secondary)', fontWeight: 600 }}>
          <Icon className="report-tile__icon" size={ICON_SIZE.control} aria-hidden="true" /><span>{label}</span>
        </Box>
        <Typography component="span" data-alarm={alarm || undefined} sx={{ fontSize: 'var(--font-title-page)', fontWeight: 800, lineHeight: 1.2,
          fontVariantNumeric: 'tabular-nums', color: alarm ? 'var(--health-off-fg)' : 'inherit' }}>
          {value}
        </Typography>
        <Box component="span" sx={{ fontSize: 'var(--font-caption)', color: to ? 'var(--primary)' : 'var(--text-secondary)', fontWeight: to ? 600 : 400 }}>
          {line}{to && <> <span aria-hidden="true">→</span></>}
          {to && hint && hint !== line && <Box component="span" sx={visuallyHidden}>{hint}</Box>}
        </Box>
        {change}
      </Box>
      {picture}
    </>
  );
  const sx = { ...surface('card', { interactive: Boolean(to) }), display: 'flex', alignItems: 'center', gap: 1.5, color: 'inherit', textDecoration: 'none' };
  return to ? <Box component={Link} to={to} className="report-block" sx={sx}>{body}</Box> : <Box className="report-block" sx={sx}>{body}</Box>;
}

/** The two main kinds of open blockers, "2 money, 1 knowledge". */
function mainKinds(report: ManagementReport) {
  return Object.entries(report.blockersByKind)
    .filter(([, count]) => (count ?? 0) > 0)
    .sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0))
    .slice(0, 2)
    .map(([kind, count]) => `${count} ${tr(obstacleTypeLabels[kind as ObstacleType]).toLowerCase()}`)
    .join(', ');
}

/**
 * V125 FR-125-09: the five key numbers. Overdue and blocked above zero are red and open the list with exactly these rows;
 * zero and "due soon" have the normal text colour. A reader gets no links.
 */
export function ReportKeyNumbers({ report, filter, shared }: Readonly<{ report: ManagementReport; filter: ReportFilter; shared: boolean }>) {
  const { headline } = report;
  const compared = report.comparison?.headline;
  const change = (value: number | undefined, words: string) => (compared && value !== undefined ? <ChangeLine value={value} words={words} /> : undefined);
  const count = (value: number | undefined, noun: string) => change(value, changeWords('count', value ?? 0, noun));
  const { RED = 0, AMBER = 0, GREEN = 0, DONE_OPEN_WORK = 0 } = headline.goalsByHealth;
  // V102 (FR-102-12, FR-102-13): the same number as on the Dashboard; a report saved before V102 has only the tasks.
  const steps = headline.blockedSteps ?? 0;
  const blocked = headline.blockedTasks + steps;
  const overdueTo = !shared && headline.overdueTasks > 0 ? overdueTasksLink(filter) : undefined;
  const blockedTo = !shared && headline.blockedTasks > 0 ? blockedTasksLink(filter) : undefined;
  const blockedLine = steps > 0 ? listCounts({ steps, tasks: headline.blockedTasks }) : tr('View blocked tasks');
  return (
    <Box component="section" aria-label={tr('Key metrics')} className="report-tiles">
      <KeyNumber icon={TrendingUp} label={tr('Overall progress')} value={`${headline.overallProgress}%`}
        line={tr('Across {count} active goal(s)', { count: RED + AMBER + GREEN + DONE_OPEN_WORK })}
        picture={<Ring value={Number(headline.overallProgress)} />}
        change={change(compared?.overallProgress, changeWords('progress', compared?.overallProgress ?? 0, ''))} />
      <KeyNumber icon={Clock} label={tr('Overdue tasks')} value={headline.overdueTasks} alarm={headline.overdueTasks > 0}
        line={headline.overdueTasks === 0 ? tr('Nothing is late') : overdueTo ? tr('View overdue tasks') : tr('Past their due date')} to={overdueTo}
        change={count(compared?.overdueTasks, tr('overdue tasks'))} />
      <KeyNumber icon={Ban} label={steps > 0 ? tr('Blocked') : tr('Blocked tasks')} value={blocked} alarm={blocked > 0}
        line={blocked === 0 ? tr('Nothing is blocked') : steps > 0 || blockedTo ? blockedLine : tr('Waiting for help')}
        to={blockedTo} hint={tr('View blocked tasks')} change={count(compared?.blockedTasks, tr('blocked tasks'))} />
      <KeyNumber icon={ShieldAlert} label={tr('Open blockers')} value={headline.openBlockers} line={mainKinds(report) || tr('None open')}
        change={count(compared?.openBlockers, tr('open blockers'))} />
      <KeyNumber icon={CalendarClock} label={tr('Due in next 14 days')} value={headline.dueSoonTasks}
        line={tr('Due by {date}', { date: reportDate(dueSoonUntil(report.asOf)) })}
        change={count(compared?.dueSoonTasks, tr('tasks due soon'))} />
    </Box>
  );
}
