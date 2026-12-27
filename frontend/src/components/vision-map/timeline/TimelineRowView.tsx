import { memo, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { ArrowLeft, ArrowRight, ChevronDown, ChevronRight, CircleCheck, MoreVertical, Plus } from 'lucide-react';
import IconButton from '@mui/material/IconButton';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Tooltip from '@mui/material/Tooltip';
import { RecordCode } from '../../common/RecordCode';
import { useI18n } from '../../../i18n/I18nContext';
import { priorityLabels } from '../../../utils/enumLabels';
import type { TimelineKind, TimelineMarker, TimelineRow } from '../../../utils/timeline';
import { TickBox } from '../tree/TreeCells';
import { Highlight } from '../tree/TreeRowParts';
import { LevelIcon, TONE_ICON, barTone } from './barLook';
import { MARKER_INFO } from './TimelineLegend';
import { BAR_HEIGHT, labelWidth as widthOf } from './timelineScale';
import { KIND_LABEL, barDay, barSentences, shortDay } from './timelineText';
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
  /** V112 (FR-112-12): the window "Move dates". */
  onMoveDates?: (row: TimelineRow) => void;
};

/** A row's actions: add a child, edit, archive, or restore once archived. */
export function TimelineRowMenu({ row, actions }: Readonly<{ row: TimelineRow; actions: RowActions }>) {
  const { t } = useI18n();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const run = (action: (target: TimelineRow) => void) => () => { setAnchor(null); action(row); };
  const items = row.archived
    ? [actions.onRestore && <MenuItem key="restore" onClick={run(actions.onRestore)}>{t('Restore')}</MenuItem>]
    : [
        actions.onAdd && row.kind !== 'task' && <MenuItem key="add" onClick={run(actions.onAdd)}>{t(ROW_ADD_LABEL[row.kind])}</MenuItem>,
        <MenuItem key="edit" onClick={run(actions.onEdit)}>{t('Edit')}</MenuItem>,
        actions.onMoveDates && <MenuItem key="move" onClick={run(actions.onMoveDates)}>{t('Move dates…')}</MenuItem>,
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

/** Where the calendar draws; the same object for every row until it changes. */
export type RowPlace = { labelWidth: number; trackWidth: number; rangeStart: number; pxPerDay: number; rowHeight: number };

/** What a row calls. These stay the same functions, so a row is drawn again only when it changes (NFR-124-04). */
export type RowCalls = {
  toggle: (key: string) => void;
  tick: (row: TimelineRow, done: boolean) => void;
  open: (row: TimelineRow) => void;
  show: (row: TimelineRow) => void;
  barClick: (row: TimelineRow) => void;
  barKey: (event: KeyboardEvent<HTMLElement>, row: TimelineRow) => void;
  barPointerDown: (event: ReactPointerEvent<HTMLElement>, row: TimelineRow) => void;
  barPointerMove: (event: ReactPointerEvent<HTMLElement>, row: TimelineRow) => void;
  barPointerUp: (row: TimelineRow) => void;
  barPointerCancel: () => void;
};

type RowProps = {
  row: TimelineRow;
  place: RowPlace;
  calls: RowCalls;
  /** Undefined on a view-only timeline. */
  actions?: RowActions;
  readOnly: boolean;
  open: boolean;
  find: string;
  markers: TimelineMarker[];
  markerText: (marker: TimelineMarker) => string;
  statusLabel: (row: TimelineRow) => string;
  /** The side of the days in view on which the whole bar lies (FR-124-19). */
  side: 'before' | 'after' | null;
  movable: boolean;
  /** The change under way on this row only. */
  shift: Shift | null;
  spanStart: number;
  spanEnd: number;
  saving: boolean;
  /** The match that Find stands on. */
  current: boolean;
  /** FR-124-22: the tick circle of a task, or null where nothing can be completed. */
  ticked: boolean | null;
};

/** NFR-124-03: the button of a mark; its sign inside is 16 px. */
const MARK_SIZE = 24;

const markLeft = (day: number, { rangeStart, pxPerDay }: RowPlace) => (day - rangeStart) * pxPerDay + (pxPerDay - MARK_SIZE) / 2;

/** Marks closer than one icon apart alternate between an upper and a lower lane, so none hides another. */
function staggered(list: TimelineMarker[], { rangeStart, pxPerDay }: RowPlace) {
  let lastX = Number.NEGATIVE_INFINITY;
  let lastLane = 1;
  return list.map((marker) => {
    const x = (marker.day - rangeStart) * pxPerDay;
    const lane = x - lastX < 16 && lastLane === 0 ? 1 : 0;
    lastX = x;
    lastLane = lane;
    return { marker, lane };
  });
}

/** FR-124-14: a title that is cut is shown in full on hover and on focus. */
function RowTitle({ row, find, onOpen }: Readonly<{ row: TimelineRow; find: string; onOpen?: () => void }>) {
  const { t } = useI18n();
  const [full, setFull] = useState(false);
  const look = (element: HTMLElement) => setFull(element.scrollWidth > element.clientWidth);
  const className = `vm-row-title vm-row-title--${row.kind}`;
  const words = <><Highlight text={row.title} find={find} />{row.archived ? ` ${t('(archived)')}` : ''}</>;
  return (
    <Tooltip title={row.title} open={full} placement="top-start" disableInteractive>
      {onOpen ? (
        <button type="button" className={className} onClick={onOpen}
          onMouseEnter={(event) => look(event.currentTarget)} onMouseLeave={() => setFull(false)}
          onFocus={(event) => look(event.currentTarget)} onBlur={() => setFull(false)}>
          {words}
        </button>
      ) : (
        <span className={className} onMouseEnter={(event) => look(event.currentTarget)} onMouseLeave={() => setFull(false)}>{words}</span>
      )}
    </Tooltip>
  );
}

/** The sticky cell with what the row is. Its actions stand at the end, in one column. */
function RowLabel({ row, place, calls, actions, readOnly, open, find, ticked }: Readonly<Pick<RowProps, 'row' | 'place' | 'calls' | 'actions' | 'readOnly' | 'open' | 'find' | 'ticked'>>) {
  const { t } = useI18n();
  const canAdd = actions?.onAdd && row.kind !== 'task' && !row.archived;
  return (
    <div className="vm-timeline__sticky-label" style={{ width: place.labelWidth, paddingLeft: 6 + row.depth * 16 }}>
      {row.hasChildren && (
        <button
          type="button"
          className="vm-timeline__toggle"
          aria-expanded={open}
          aria-label={open ? t('Collapse {title}', { title: row.title }) : t('Expand {title}', { title: row.title })}
          onClick={() => calls.toggle(row.key)}
        >
          {open ? <ChevronDown size={ICON_SIZE.control} aria-hidden="true" /> : <ChevronRight size={ICON_SIZE.control} aria-hidden="true" />}
        </button>
      )}
      {!row.hasChildren && (ticked === null
        ? <span className="vm-timeline__toggle" aria-hidden="true" />
        : <TickBox title={row.title} checked={ticked} onChange={(done) => calls.tick(row, done)} />)}
      <LevelIcon kind={row.kind} />
      {row.code && <span className="vm-row-code"><RecordCode code={row.code} /></span>}
      <RowTitle row={row} find={find} onOpen={readOnly ? undefined : () => calls.open(row)} />
      {row.blocked && <span className="map-marker map-marker--blocked">{t('Blocked')}</span>}
      {row.overdueDays > 0 && <span className="map-marker map-marker--late">{t('Late')}</span>}
      {row.resting && row.kind !== 'dream' && <span className="map-marker">{t('Paused')}</span>}
      {actions && (
        <span className="vm-row-actions">
          {canAdd && row.kind !== 'task' && (
            <button
              type="button"
              className="vm-timeline__toggle vm-timeline__add"
              aria-label={t(ADD_CHILD_LABEL[row.kind], { title: row.title })}
              title={t(ADD_CHILD_LABEL[row.kind], { title: row.title })}
              onClick={() => actions.onAdd?.(row)}
            >
              <Plus size={ICON_SIZE.inline} aria-hidden="true" />
            </button>
          )}
          <TimelineRowMenu row={row} actions={actions} />
        </span>
      )}
    </div>
  );
}

function completedText(row: TimelineRow, t: (text: string, values?: Record<string, string | number>) => string) {
  const done = row.completedOn ?? row.end;
  const difference = done - row.end;
  const date = barDay(done);
  return difference < 0
    ? t('Completed on {date}, {days} day(s) early', { date, days: -difference })
    : t('Completed on {date}, {days} day(s) late', { date, days: difference });
}

/** The room a sign takes in a bar, and the space at both its ends. */
const ICON_ROOM = 16;
const BAR_PADDING = 8;

/**
 * What stands in a bar and what beside it. The number is always there: beside
 * the bar when the bar is too short for it. The title is only ever inside
 * (FR-124-15).
 */
function barText(width: number, percent: string, hasIcon: boolean) {
  const icon = hasIcon ? ICON_ROOM : 0;
  const number = widthOf(percent) + BAR_PADDING;
  return {
    iconInside: hasIcon && width >= ICON_ROOM + BAR_PADDING,
    numberInside: width >= icon + number,
    titleInside: width >= icon + number + 70,
  };
}

function TimelineBar({ row, place, calls, readOnly, statusLabel, movable, shift, spanStart, spanEnd, saving }: Readonly<Omit<RowProps, 'find' | 'open' | 'markers' | 'markerText' | 'side' | 'current' | 'ticked'>>) {
  const { t } = useI18n();
  const { rangeStart, pxPerDay, rowHeight, labelWidth } = place;
  const left = (spanStart - rangeStart) * pxPerDay;
  const width = Math.max(10, (spanEnd - spanStart + 1) * pxPerDay);
  const isShifted = shift !== null && shift.delta !== 0;
  const tone = barTone(row);
  const Icon = TONE_ICON[tone];
  const percent = `${row.progress}%`;
  const inside = barText(width, percent, Icon !== undefined);
  // Beside the bar, and after the sign of the day of completion when that stands there.
  const beside = left + width + 4;
  const mark = row.completedOn !== null && row.completedOn !== row.end ? markLeft(row.completedOn, place) : null;
  const markThere = mark !== null && mark + MARK_SIZE > beside && mark < beside + widthOf(percent);
  const numberLeft = markThere ? mark + MARK_SIZE : beside;
  const sentences = barSentences(row);
  const descriptionId = `vm-bar-desc-${row.key}`;
  const late = row.overdueDays > 0;

  const ariaLabel = [
    `${t(KIND_LABEL[row.kind])} ${row.code} ${row.title}`,
    `${barDay(row.start)} – ${barDay(row.end)}`,
    statusLabel(row),
    percent,
    ...(late ? [t('Late')] : []),
    ...(row.resting && row.kind !== 'dream' ? [t('Paused')] : []),
  ].join(', ');
  const name = isShifted
    ? `${ariaLabel}, ${t('moving to {start} – {end}, Enter saves', { start: barDay(spanStart), end: barDay(spanEnd) })}`
    : ariaLabel;

  const tooltip = (
    <span className="vm-tip">
      <strong>{t(KIND_LABEL[row.kind])} {row.code} · {row.title}</strong>
      <span>{shortDay(row.start, true)} – {shortDay(row.end, true)}</span>
      <span>{statusLabel(row)} · {percent}</span>
      {row.priority && <span>{t('Priority')}: {t(priorityLabels[row.priority as keyof typeof priorityLabels] ?? row.priority)}</span>}
      {row.owner && <span>{t('Owner')}: {row.owner}</span>}
      {sentences.map((sentence) => <span key={sentence}>{sentence}</span>)}
    </span>
  );

  const Bar = readOnly ? 'span' : 'button';
  return (
    <>
      <span id={descriptionId} className="sr-only">{sentences.join('. ')}</span>
      <Tooltip title={isShifted ? '' : tooltip} placement="top" arrow describeChild enterDelay={100} enterNextDelay={100}>
        <Bar
          {...(readOnly ? { role: 'img', tabIndex: 0 } : { type: 'button' as const })}
          className={`vm-timeline__bar vm-tone--${tone}${movable ? ' vm-timeline__bar--movable' : ''}${isShifted ? ' vm-timeline__bar--shifted' : ''}${row.resting ? ' vm-timeline__bar--resting' : ''}`}
          aria-label={name}
          aria-describedby={sentences.length ? descriptionId : undefined}
          aria-busy={saving || undefined}
          onClick={() => calls.barClick(row)}
          onKeyDown={(event: KeyboardEvent<HTMLElement>) => calls.barKey(event, row)}
          onPointerDown={(event: ReactPointerEvent<HTMLElement>) => calls.barPointerDown(event, row)}
          onPointerMove={(event: ReactPointerEvent<HTMLElement>) => calls.barPointerMove(event, row)}
          onPointerUp={() => calls.barPointerUp(row)}
          onPointerCancel={calls.barPointerCancel}
          style={{
            left,
            width,
            top: (rowHeight - 1 - BAR_HEIGHT) / 2,
            height: BAR_HEIGHT,
            borderLeftStyle: row.startWorkedOut ? 'dashed' : 'solid',
            borderRightStyle: row.endWorkedOut ? 'dashed' : 'solid',
          }}
        >
          <span className="vm-timeline__fill" style={{ width: `${Math.min(100, Math.max(0, row.progress))}%` }} />
          {row.overrunFrom !== null && (
            <span className="vm-timeline__overrun" aria-hidden="true" style={{ left: Math.max(0, (row.overrunFrom - row.start) * pxPerDay), right: 0 }} />
          )}
          {late && <span className="vm-timeline__overdue" aria-hidden="true" />}
          {(inside.iconInside || inside.numberInside) && (
            <span className="vm-timeline__label" aria-hidden="true" style={{ left: labelWidth + 6 }}>
              {inside.iconInside && Icon && <Icon size={ICON_SIZE.inline} strokeWidth={2.5} />}
              {/* Drawn by CSS beside a title: the text of the button is then the title, which its name holds word for word (WCAG 2.5.3). */}
              {inside.numberInside && (inside.titleInside ? <span data-percent={percent} /> : <span>{percent}</span>)}
              {inside.titleInside && <span className="vm-timeline__label-title">{row.title}</span>}
            </span>
          )}
          {movable && <span className="vm-timeline__handle vm-timeline__handle--start" data-handle="start" aria-hidden="true" />}
          {movable && <span className="vm-timeline__handle vm-timeline__handle--end" data-handle="end" aria-hidden="true" />}
        </Bar>
      </Tooltip>
      {isShifted && (
        // FR-124-24: where the bar would go; the name of the bar says the same.
        <span className="vm-timeline__bar-text vm-timeline__bar-text--dates" aria-hidden="true" style={{ left: beside }}>
          {spanStart === spanEnd ? shortDay(spanEnd) : `${shortDay(spanStart)} – ${shortDay(spanEnd)}`}
        </span>
      )}
      {!inside.numberInside && !isShifted && (
        <span className="vm-timeline__bar-text" aria-hidden="true" style={{ left: numberLeft }}>{percent}</span>
      )}
    </>
  );
}

/** FR-124-19: the date of a bar that lies outside the days in view; a press brings the bar there. */
function ShowBar({ row, side, onShow }: Readonly<{ row: TimelineRow; side: 'before' | 'after'; onShow: () => void }>) {
  const { t } = useI18n();
  const date = shortDay(side === 'before' ? row.end : row.start, undefined, false);
  return (
    // Not a stop of its own for the Tab key: the bar is one, and moving to it brings it into view as well.
    <button type="button" tabIndex={-1} className={`vm-show-bar vm-show-bar--${side}`} onClick={onShow}
      aria-label={t('{date}: show the bar of {title}', { date, title: row.title })}>
      {side === 'before' && <ArrowLeft size={ICON_SIZE.inline} aria-hidden="true" />}
      {date}
      {side === 'after' && <ArrowRight size={ICON_SIZE.inline} aria-hidden="true" />}
    </button>
  );
}

/** The marks of a dream and the day a task was really completed. */
function RowMarks({ row, place, markers, markerText }: Readonly<Pick<RowProps, 'row' | 'place' | 'markers' | 'markerText'>>) {
  const { t } = useI18n();
  const middle = (place.rowHeight - 1 - MARK_SIZE) / 2;
  return (
    <>
      {staggered(markers, place).map(({ marker, lane }) => {
        const { icon: Icon, colour } = MARKER_INFO[marker.type];
        const text = markerText(marker);
        return (
          <Tooltip key={marker.key} title={text} placement="top" arrow>
            <button type="button" className="vm-timeline__marker" aria-label={text} style={{ left: markLeft(marker.day, place), top: middle + (lane === 0 ? -9 : 9), color: colour }}>
              <span><Icon size={ICON_SIZE.control} aria-hidden="true" /></span>
            </button>
          </Tooltip>
        );
      })}
      {row.completedOn !== null && row.completedOn !== row.end && (
        <Tooltip title={completedText(row, t)} placement="top" arrow>
          <button type="button" className="vm-timeline__marker" aria-label={completedText(row, t)} style={{ left: markLeft(row.completedOn, place), top: middle, color: 'var(--level-done-edge)' }}>
            <span><CircleCheck size={ICON_SIZE.control} aria-hidden="true" /></span>
          </button>
        </Tooltip>
      )}
    </>
  );
}

/**
 * One row of the calendar: its sticky title cell and its bar. V49
 * (FR-49-05): the bar explains itself in a tooltip on hover and focus, and
 * the same sentences are its accessible description. V124: the colour says
 * the level or the state, and red still means late only.
 */
export const TimelineRowView = memo(function TimelineRowView(props: Readonly<RowProps>) {
  const { row, place, calls, actions, readOnly, open, find, markers, markerText, side, current, ticked } = props;
  return (
    <div data-row-key={row.key} className={`vm-timeline__row vm-timeline__row--${row.kind}${row.archived ? ' vm-timeline__row--archived' : ''}${current ? ' vm-timeline__row--current' : ''}`} style={{ height: place.rowHeight }}>
      <RowLabel row={row} place={place} calls={calls} actions={actions} readOnly={readOnly} open={open} find={find} ticked={ticked} />
      <div className="vm-timeline__track" style={{ minWidth: place.trackWidth }}>
        <TimelineBar {...props} />
        <RowMarks row={row} place={place} markers={markers} markerText={markerText} />
        {side && <ShowBar row={row} side={side} onShow={() => calls.show(row)} />}
      </div>
    </div>
  );
});
