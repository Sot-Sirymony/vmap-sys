import type { ReactNode } from 'react';
import { Link as RouterLink } from 'react-router';
import Link from '@mui/material/Link';
import { tr } from '../../i18n/translate';
import type { FollowUp, Obstacle, TaskItem, VisionStep } from '../../types/vision';
import { obstacleTypeLabels, severityLabels } from '../../utils/enumLabels';
import { whoCouldHelp } from '../../utils/helperCategories';
import { needsPlacing, placementText } from '../../utils/obstaclePlacement';
import { severityRank } from '../../utils/sortRank';
import type { DataTableColumn } from '../common/DataTable';
import { StatusBadge } from '../common/StatusBadge';
import { PhoneCard } from '../common/PhoneCard';
import { FollowUpHistoryButton } from '../follow-ups/FollowUpHistory';
import { HelperActionSummary, actionIsOpen } from './HelperAction';

/** V48 (FR-48-15): the columns the Obstacles table can add to its default six. */
export const OPTIONAL_OBSTACLE_COLUMNS = [
  { key: 'severity', label: tr('Severity') },
  { key: 'letterRank', label: tr('Rank') },
  { key: 'suggestedPartner', label: tr('Who could help') },
  { key: 'solution', label: tr('Solution') },
];

/**
 * V44 (FR-33): an open obstacle that nothing is acting on: no open action of
 * its own and none on any of its helpers.
 */
export function hasNoNextAction(obstacle: Obstacle): boolean {
  if (obstacle.archived || (obstacle.status !== 'OPEN' && obstacle.status !== 'IN_PROGRESS')) {
    return false;
  }
  return !actionIsOpen(obstacle.action) && !(obstacle.helpers ?? []).some((link) => actionIsOpen(link.action));
}

/** V48 (FR-48-15): the helpers by how far they have got, such as "2 asked · 1 helping"; empty when there are none. */
export function helperSummary(obstacle: Obstacle): string {
  const links = obstacle.helpers ?? [];
  const count = (status: string) => links.filter((link) => link.helpStatus === status).length;
  return [
    count('TO_ASK') > 0 ? tr('{count} to ask', { count: count('TO_ASK') }) : '',
    count('ASKED') > 0 ? tr('{count} asked', { count: count('ASKED') }) : '',
    count('HELPING') > 0 ? tr('{count} helping', { count: count('HELPING') }) : '',
    count('DONE') > 0 ? tr('{count} done', { count: count('DONE') }) : '',
  ].filter(Boolean).join(' · ');
}

/** V38.3, V48: the helpers by status, linking to the Helpers page with just this obstacle's helpers; none says so. */
export function HelperCountLink({ obstacle, fits = 0, onFind }: Readonly<{
  obstacle: Obstacle;
  /** FR-70-10: how many of the user's helpers are for this obstacle's kind. */
  fits?: number;
  onFind?: (obstacle: Obstacle) => void;
}>) {
  const count = obstacle.helpers?.length ?? 0;
  if (count === 0 && fits > 0 && onFind) {
    return (
      <Link component="button" type="button" underline="always" onClick={() => onFind(obstacle)}>
        {fits === 1 ? tr('1 helper fits') : tr('{count} helpers fit', { count: fits })}
      </Link>
    );
  }
  if (count === 0) {
    return <span className="muted">{tr('None yet')}</span>;
  }
  return (
    <Link component={RouterLink} to={`/helpers?obstacleId=${obstacle.id}`} underline="always"
      aria-label={tr('Show the {count} helpers of {title}', { count, title: obstacle.title })}>
      {helperSummary(obstacle)}
    </Link>
  );
}

/** V17 BL-FR-05: where the blocker sits; "Not on a step yet" stands out. */
function Placement({ obstacle, steps, tasks }: Readonly<{ obstacle: Obstacle; steps: VisionStep[]; tasks: TaskItem[] }>) {
  return needsPlacing(obstacle)
    ? <span className="placement-missing">{obstacle.anchorArchived ? tr('Its step was archived') : tr('Not on a step yet')}</span>
    : <>{placementText(obstacle, steps, tasks)}</>;
}

function NextAction({ obstacle, followUps }: Readonly<{ obstacle: Obstacle; followUps: FollowUp[] }>) {
  return (
    <>
      {obstacle.action && actionIsOpen(obstacle.action) ? <HelperActionSummary action={obstacle.action} />
        : hasNoNextAction(obstacle) ? <span className="no-next-action">{tr('No next action')}</span>
        : obstacle.action ? <HelperActionSummary action={obstacle.action} /> : '—'}
      <FollowUpHistoryButton followUps={followUps} sourceName={obstacle.title} />
    </>
  );
}

type ColumnContext = {
  steps: VisionStep[];
  tasks: TaskItem[];
  actionsBySource: Map<string, FollowUp[]>;
  /** The optional columns the user chose to show. */
  shown: string[];
  onOpen: (obstacle: Obstacle) => void;
  renderActions: (obstacle: Obstacle) => ReactNode;
  /** FR-70-10: helpers of the obstacle's kind, offered when none is linked yet. */
  fitsFor?: (obstacle: Obstacle) => number;
  onFindHelp?: (obstacle: Obstacle) => void;
  /** V103: the status and severity, changed in the row; plain badges without them. */
  renderStatus?: (obstacle: Obstacle) => ReactNode;
  renderSeverity?: (obstacle: Obstacle) => ReactNode;
};

/**
 * V48 (FR-48-15): title, kind, where, helpers, next action and status by
 * default; severity, rank, who could help and solution when chosen. The
 * title opens the obstacle in the drawer (FR-48-04).
 */
export function obstacleColumns({ steps, tasks, actionsBySource, shown, onOpen, renderActions, fitsFor, onFindHelp, renderStatus, renderSeverity }: ColumnContext): DataTableColumn<Obstacle>[] {
  const all: (DataTableColumn<Obstacle> & { optional?: boolean })[] = [
    {
      key: 'title', label: tr('Title'), className: 'title-col', sortValue: (obstacle) => obstacle.title, sx: { fontWeight: 500 },
      render: (obstacle) => <button type="button" className="link-button row-title-link" onClick={() => onOpen(obstacle)}>{obstacle.title}</button>,
    },
    {
      key: 'obstacleType', label: tr('Kind'), sortValue: (obstacle) => obstacleTypeLabels[obstacle.obstacleType],
      render: (obstacle) => obstacleTypeLabels[obstacle.obstacleType],
    },
    {
      key: 'placement', label: tr('Where'), sortValue: (obstacle) => placementText(obstacle, steps, tasks),
      render: (obstacle) => <Placement obstacle={obstacle} steps={steps} tasks={tasks} />,
    },
    { key: 'helpers', label: tr('Helpers'), sortValue: (obstacle) => obstacle.helpers?.length ?? 0, render: (obstacle) => <HelperCountLink obstacle={obstacle} fits={fitsFor?.(obstacle) ?? 0} onFind={onFindHelp} /> },
    {
      key: 'nextAction', label: tr('Next action'), sortValue: (obstacle) => obstacle.action?.title ?? '',
      render: (obstacle) => <NextAction obstacle={obstacle} followUps={actionsBySource.get(`OBSTACLE:${obstacle.id}`) ?? []} />,
    },
    { key: 'status', label: tr('Status'), sortValue: (obstacle) => obstacle.status, render: renderStatus ?? ((obstacle) => <StatusBadge status={obstacle.status} />) },
    {
      key: 'severity', label: tr('Severity'), optional: true, sortValue: (obstacle) => severityRank(obstacle.severity),
      render: renderSeverity ?? ((obstacle) => <StatusBadge status={obstacle.severity} />),
    },
    { key: 'letterRank', label: tr('Rank'), optional: true, sortValue: (obstacle) => obstacle.letterRank ?? '', render: (obstacle) => obstacle.letterRank ?? '—' },
    {
      key: 'suggestedPartner', label: tr('Who could help'), optional: true, sortValue: (obstacle) => whoCouldHelp(obstacle.obstacleType),
      render: (obstacle) => whoCouldHelp(obstacle.obstacleType),
    },
    { key: 'solution', label: tr('Solution'), optional: true, sortValue: (obstacle) => obstacle.solution, render: (obstacle) => obstacle.solution || '-' },
    { key: 'actions', label: tr('Action'), className: 'row-actions', render: renderActions },
  ];
  return all.filter((column) => !column.optional || shown.includes(column.key)).map(({ optional: _optional, ...column }) => column);
}

/** V48 (FR-48-18): the phone card: title, status, one line of story, next action. */
export function ObstacleCard({ obstacle, followUps, onOpen, menu, nextStep, place, status, severity }: Readonly<{
  obstacle: Obstacle; followUps: FollowUp[]; onOpen: (obstacle: Obstacle) => void;
  /** V86 (FR-86-06): the ⋮ with Get help and the record's actions. */
  menu: ReactNode;
  /** The one next step (V80, FR-80-03), beside what is being done about it. */
  nextStep?: ReactNode;
  /** V86 (FR-86-06): the step or task it blocks, as the card's path. */
  place?: string;
  status?: ReactNode;
  severity?: ReactNode;
}>) {
  const helpers = helperSummary(obstacle);
  // V86 (FR-86-06): the same phone card as tasks, steps and goals.
  return (
    <PhoneCard
      title={obstacle.title}
      onOpen={() => onOpen(obstacle)}
      menu={menu}
      path={place}
      status={status ?? <StatusBadge status={obstacle.status} />}
      meta={<>{obstacleTypeLabels[obstacle.obstacleType]} · {severity ?? severityLabels[obstacle.severity]}</>}
    >
      <p className="phone-card-meta">{helpers || tr('No one is lined up to help yet.')}</p>
      <div className="phone-card-actions">
        <div className="support-card__next"><NextAction obstacle={obstacle} followUps={followUps} /></div>
        {nextStep}
      </div>
    </PhoneCard>
  );
}
