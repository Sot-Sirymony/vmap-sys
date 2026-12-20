import { useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { Ban, ChevronDown, ChevronRight, CircleCheck, MoreVertical, Plus } from 'lucide-react';
import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';
import Link from '@mui/material/Link';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { RecordCode } from '../../common/RecordCode';
import { tintColors } from '../../common/TintedChip';
import { useI18n } from '../../../i18n/I18nContext';
import { priorityLabels } from '../../../utils/enumLabels';
import { progressTone } from '../../../utils/progressTone';
import type { TimelineKind, TimelineMarker, TimelineRow } from '../../../utils/timeline';
import { MARKER_INFO } from './TimelineLegend';
import { BAR_HEIGHT, ROW_HEIGHT } from './timelineScale';
import { KIND_LABEL, barSentences, shortDay } from './timelineText';
import type { Shift } from './useBarShift';
import { ICON_SIZE } from '../../../design/sizes';

const ADD_CHILD_LABEL: Record<Exclude<TimelineKind, 'task'>, string> = {
  dream: 'Add a goal to {title}',
  goal: 'Add a step to {title}',
  step: 'Add a task to {title}',
};

const ROW_ADD_LABEL: Record<Exclude<TimelineKind, 'task'>, string> = {
  dream: 'Add goal',
  goal: 'Add step',
  step: 'Add task',
};

export type RowActions = {
  onAdd?: (row: TimelineRow) => void;
  onEdit: (row: TimelineRow) => void;
  onArchive?: (row: TimelineRow) => void;
  onRestore?: (row: TimelineRow) => void;
};

/** A row's actions: add a child, edit, archive, or restore once archived. */
export function TimelineRowMenu({ row, actions }: { row: TimelineRow; actions: RowActions }) {
  const { t } = useI18n();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const run = (action: (target: TimelineRow) => void) => () => { setAnchor(null); action(row); };
  const items = row.archived
    ? [actions.onRestore && <MenuItem key="restore" onClick={run(actions.onRestore)}>{t('Restore')}</MenuItem>]
    : [
        actions.onAdd && row.kind !== 'task' && <MenuItem key="add" onClick={run(actions.onAdd)}>{t(ROW_ADD_LABEL[row.kind])}</MenuItem>,
        <MenuItem key="edit" onClick={run(actions.onEdit)}>{t('Edit')}</MenuItem>,
        actions.onArchive && <MenuItem key="archive" onClick={run(actions.onArchive)}>{t('Archive')}</MenuItem>,
      ];
  if (!items.some(Boolean)) return null;
  return (
    <>
      <IconButton
        size="small"
        className="vm-timeline__menu"
        aria-label={t('Actions for {title}', { title: row.title })}
        aria-haspopup="menu"
        onClick={(event) => { event.stopPropagation(); setAnchor(event.currentTarget); }}
        sx={{ flex: 'none', p: 0.25 }}
      >
        <MoreVertical size={ICON_SIZE.inline} aria-hidden="true" />
      </IconButton>
      <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)}>
        {items.filter(Boolean)}
      </Menu>
    </>
  );
}

/** What every row needs from the timeline that draws it. */
export type RowContext = {
  labelWidth: number;
  trackWidth: number;
  rangeStart: number;
  pxPerDay: number;
  readOnly: boolean;
  expanded: ReadonlySet<string>;
  onToggle: (key: string) => void;
  onOpen: (row: TimelineRow) => void;
  onQuickAdd?: (row: TimelineRow) => void;
  /** Row menu actions; none on a view-only timeline. */
  actions?: RowActions;
  statusHue: (status: string) => string;
  statusLabel: (row: TimelineRow) => string;
  formatDay: (day: number) => string;
  markers: TimelineMarker[];
  markerText: (marker: TimelineMarker) => string;
  shift: Shift | null;
  shifted: (row: TimelineRow) => { start: number; end: number };
  movable: (row: TimelineRow) => boolean;
  savingKey: string | null;
  onBarClick: (row: TimelineRow) => void;
  onBarKey: (event: KeyboardEvent<HTMLElement>, row: TimelineRow) => void;
  onBarPointerDown: (event: ReactPointerEvent<HTMLElement>, row: TimelineRow) => void;
  onBarPointerMove: (event: ReactPointerEvent<HTMLElement>, row: TimelineRow) => void;
  onBarPointerUp: (row: TimelineRow) => void;
  onBarPointerCancel: () => void;
};

/** Marks closer than one icon apart alternate between an upper and a lower lane, so none hides another. */
function staggered(list: TimelineMarker[], rangeStart: number, pxPerDay: number) {
  let lastX = Number.NEGATIVE_INFINITY;
  let lastLane = 1;
  return list.map((marker) => {
    const x = (marker.day - rangeStart) * pxPerDay;
    const lane = x - lastX < 16 ? (lastLane === 0 ? 1 : 0) : 0;
    lastX = x;
    lastLane = lane;
    return { marker, lane };
  });
}

/**
 * One row of the calendar: its sticky title cell and its bar. V49
 * (FR-49-05): the bar explains itself in a tooltip on hover and focus, and
 * the same sentences are its accessible description. FR-49-06: late is red
 * and always says "Late".
 */
export function TimelineRowView({ row, ctx }: { row: TimelineRow; ctx: RowContext }) {
  const { t } = useI18n();
  const { labelWidth, trackWidth, rangeStart, pxPerDay, readOnly, expanded } = ctx;
  const tint = tintColors(ctx.statusHue(row.status));
  const span = ctx.shifted(row);
  const left = (span.start - rangeStart) * pxPerDay;
  const width = Math.max(10, (span.end - span.start + 1) * pxPerDay);
  const canMove = ctx.movable(row);
  const isShifted = ctx.shift?.key === row.key && ctx.shift.delta !== 0;
  const isDream = row.kind === 'dream';
  const isExpanded = expanded.has(row.key);
  const showTitleInside = width >= 140;
  const showPercentInside = !showTitleInside && width >= 34;
  const completedNearRight = row.completedOn !== null && row.completedOn !== row.end
    && (row.completedOn - span.end) * pxPerDay > -12
    && (row.completedOn - span.end) * pxPerDay < 180;
  const showOutsideLabel = !showTitleInside && ctx.markers.length === 0 && !completedNearRight;
  const BarElement = readOnly ? 'span' : 'button';
  const sentences = barSentences(row);
  const descriptionId = `vm-bar-desc-${row.key}`;
  const late = row.overdueDays > 0;

  const ariaLabel = [
    `${t(KIND_LABEL[row.kind])} ${row.code} ${row.title}`,
    `${ctx.formatDay(row.start)} – ${ctx.formatDay(row.end)}`,
    ctx.statusLabel(row),
    `${row.progress}%`,
  ].join(', ');
  const name = isShifted
    ? `${ariaLabel}, ${t('moving to {start} – {end}, Enter saves', { start: ctx.formatDay(span.start), end: ctx.formatDay(span.end) })}`
    : ariaLabel;

  const tooltip = (
    <Box sx={{ display: 'grid', gap: 0.25, py: 0.5 }}>
      <Typography variant="body2" sx={{ fontWeight: 600 }}>{t(KIND_LABEL[row.kind])} {row.code} · {row.title}</Typography>
      <Typography variant="caption" component="div">{shortDay(row.start, true)} – {shortDay(row.end, true)}</Typography>
      <Typography variant="caption" component="div">{ctx.statusLabel(row)} · {row.progress}%</Typography>
      {row.priority && <Typography variant="caption" component="div">{t('Priority')}: {t(priorityLabels[row.priority as keyof typeof priorityLabels] ?? row.priority)}</Typography>}
      {row.owner && <Typography variant="caption" component="div">{t('Owner')}: {row.owner}</Typography>}
      {sentences.map((sentence) => <Typography key={sentence} variant="caption" component="div">{sentence}</Typography>)}
    </Box>
  );

  return (
    <Box
      data-row-key={row.key}
      className={`vm-timeline__row${isDream ? ' vm-timeline__row--dream' : ''}`}
      sx={{ display: 'flex', height: ROW_HEIGHT, borderBottom: 1, borderColor: 'divider', opacity: row.archived ? 0.55 : 1 }}
    >
      <Box
        className="vm-timeline__sticky-label"
        sx={{
          width: labelWidth, flex: 'none', position: 'sticky', left: 0, zIndex: 2, bgcolor: 'var(--style-card-bg)',
          borderRight: 1, borderColor: 'divider', display: 'flex', alignItems: 'center', gap: 0.5, pl: 0.5 + row.depth * 1.5, pr: 1, minWidth: 0,
        }}
      >
        {row.hasChildren ? (
          <button
            type="button"
            className="vm-timeline__toggle"
            aria-expanded={isExpanded}
            aria-label={isExpanded ? t('Collapse {title}', { title: row.title }) : t('Expand {title}', { title: row.title })}
            onClick={() => ctx.onToggle(row.key)}
          >
            {isExpanded ? <ChevronDown size={ICON_SIZE.control} aria-hidden="true" /> : <ChevronRight size={ICON_SIZE.control} aria-hidden="true" />}
          </button>
        ) : (
          <Box sx={{ width: 24, flex: 'none' }} />
        )}
        <Typography variant="caption" color="text.secondary" sx={{ flex: 'none' }}><RecordCode code={row.code} /></Typography>
        {readOnly ? (
          <Typography sx={{ fontSize: 'var(--font-body-sm)', fontWeight: isDream ? 700 : row.kind === 'goal' ? 600 : 400, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0 }}>
            {row.title}
          </Typography>
        ) : (
          <Link
            component="button"
            type="button"
            underline="hover"
            color="inherit"
            onClick={() => ctx.onOpen(row)}
            sx={{ fontSize: 'var(--font-body-sm)', fontWeight: isDream ? 700 : row.kind === 'goal' ? 600 : 400, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', textAlign: 'left', minWidth: 0 }}
          >
            {row.title}{row.archived ? ` ${t('(archived)')}` : ''}
          </Link>
        )}
        {ctx.onQuickAdd && !readOnly && row.kind !== 'task' && !row.archived && (
          <button
            type="button"
            className="vm-timeline__toggle vm-timeline__add"
            aria-label={t(ADD_CHILD_LABEL[row.kind], { title: row.title })}
            title={t(ADD_CHILD_LABEL[row.kind], { title: row.title })}
            onClick={() => ctx.onQuickAdd?.(row)}
          >
            <Plus size={ICON_SIZE.inline} aria-hidden="true" />
          </button>
        )}
        {ctx.actions && <TimelineRowMenu row={row} actions={ctx.actions} />}
        {row.blocked && <Ban size={ICON_SIZE.inline} aria-label={t('Blocked')} style={{ flex: 'none', color: ctx.statusHue('BLOCKED') }} />}
        {late && <span className="vm-timeline__late">{t('Late')}</span>}
      </Box>
      <Box sx={{ position: 'relative', minWidth: trackWidth, flexGrow: 1 }}>
        <span id={descriptionId} className="sr-only">{sentences.join('. ')}</span>
        <Tooltip title={tooltip} placement="top" arrow describeChild enterDelay={100} enterNextDelay={100}>
          <BarElement
            {...(readOnly ? { role: 'img', tabIndex: 0 } : { type: 'button' as const })}
            className={`vm-timeline__bar${canMove ? ' vm-timeline__bar--movable' : ''}${isShifted ? ' vm-timeline__bar--shifted' : ''}`}
            aria-label={name}
            aria-describedby={sentences.length ? descriptionId : undefined}
            aria-busy={ctx.savingKey === row.key || undefined}
            onClick={() => ctx.onBarClick(row)}
            onKeyDown={(event: KeyboardEvent<HTMLElement>) => ctx.onBarKey(event, row)}
            onPointerDown={(event: ReactPointerEvent<HTMLElement>) => ctx.onBarPointerDown(event, row)}
            onPointerMove={(event: ReactPointerEvent<HTMLElement>) => ctx.onBarPointerMove(event, row)}
            onPointerUp={() => ctx.onBarPointerUp(row)}
            onPointerCancel={ctx.onBarPointerCancel}
            style={{
              opacity: ctx.savingKey === row.key ? 0.6 : undefined,
              left,
              width,
              top: (ROW_HEIGHT - (isDream ? BAR_HEIGHT + 4 : BAR_HEIGHT)) / 2,
              height: isDream ? BAR_HEIGHT + 4 : BAR_HEIGHT,
              background: tint.background,
              borderColor: row.blocked ? ctx.statusHue('BLOCKED') : tint.border,
              borderWidth: row.blocked || isDream ? 2 : 1,
              borderLeftStyle: row.startWorkedOut ? 'dashed' : 'solid',
              borderRightStyle: row.endWorkedOut ? 'dashed' : 'solid',
            }}
          >
            <span
              className="vm-timeline__fill"
              style={{ width: `${Math.min(100, Math.max(0, row.progress))}%`, background: `var(--progress-${progressTone(row.progress)})` }}
            />
            {row.overrunFrom !== null && (
              <span
                className="vm-timeline__overrun"
                aria-hidden="true"
                style={{ left: Math.max(0, (row.overrunFrom - row.start) * pxPerDay), right: 0 }}
              />
            )}
            {late && <span className="vm-timeline__overdue" aria-hidden="true" />}
            {showTitleInside && (
              <span className="vm-timeline__label vm-timeline__label--sticky" aria-hidden="true" style={{ left: labelWidth + 8 }}>{row.title} · {row.progress}%</span>
            )}
            {showPercentInside && (
              <span className="vm-timeline__label" aria-hidden="true">{row.progress}%</span>
            )}
            {canMove && row.kind === 'task' && <span className="vm-timeline__handle vm-timeline__handle--start" data-handle="start" aria-hidden="true" />}
            {canMove && <span className="vm-timeline__handle vm-timeline__handle--end" data-handle="end" aria-hidden="true" />}
          </BarElement>
        </Tooltip>
        {showOutsideLabel && (
          <span className="vm-timeline__bar-text" aria-hidden="true" style={{ left: left + width + 6 }}>
            {showPercentInside ? row.title : `${row.title} · ${row.progress}%`}
            {late ? ` · ${t('Late')}` : ''}
          </span>
        )}
        {staggered(ctx.markers, rangeStart, pxPerDay).map(({ marker, lane }) => {
          const info = MARKER_INFO[marker.type];
          const Icon = info.icon;
          const text = ctx.markerText(marker);
          return (
            <Tooltip key={marker.key} title={text} placement="top" arrow>
              <button
                type="button"
                className="vm-timeline__marker"
                aria-label={text}
                style={{ left: (marker.day - rangeStart) * pxPerDay + pxPerDay / 2 - 8, top: lane === 0 ? 2 : 18, color: info.colour }}
              >
                <Icon size={ICON_SIZE.control} aria-hidden="true" />
              </button>
            </Tooltip>
          );
        })}
        {row.completedOn !== null && row.completedOn !== row.end && (
          <Tooltip title={completedText(row, ctx.formatDay, t)} placement="top" arrow>
            <button
              type="button"
              className="vm-timeline__marker"
              aria-label={completedText(row, ctx.formatDay, t)}
              style={{ left: (row.completedOn - rangeStart) * pxPerDay + pxPerDay / 2 - 8, color: 'var(--progress-done)' }}
            >
              <CircleCheck size={ICON_SIZE.control} aria-hidden="true" />
            </button>
          </Tooltip>
        )}
      </Box>
    </Box>
  );
}

function completedText(row: TimelineRow, formatDay: (day: number) => string, t: (text: string, values?: Record<string, string | number>) => string) {
  const done = row.completedOn ?? row.end;
  const difference = done - row.end;
  const date = formatDay(done);
  return difference < 0
    ? t('Completed on {date}, {days} day(s) early', { date, days: -difference })
    : t('Completed on {date}, {days} day(s) late', { date, days: difference });
}
