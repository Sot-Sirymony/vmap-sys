import { useMemo, type ReactNode } from 'react';
import { useI18n } from '../../../i18n/I18nContext';
import { busyCounts, type TimelineRow } from '../../../utils/timeline';
import { dayToDate, headerCells, labelWidth as widthOf, type HeaderCell } from './timelineScale';
import type { Calendar } from './useCalendar';

export type CalendarItem = { type: 'group'; key: string; label: string } | { type: 'row'; key: string; row: TimelineRow };

/** The two header rows, and the band of unfinished work below them. */
const HEADER_HEIGHT = 48;
const BUSY_HEIGHT = 22;

export const headerHeight = (showBusy: boolean) => HEADER_HEIGHT + (showBusy ? BUSY_HEIGHT : 0);

type Props = {
  calendar: Calendar;
  label: string;
  /** The words in the corner above the rows. */
  corner: string;
  today: number;
  rowHeight: number;
  showBusy: boolean;
  /** The rows the busy band counts, folded or not. */
  counted: TimelineRow[];
  items: CalendarItem[];
  /** The part of `items` that is drawn (TL-FR-37). */
  from: number;
  to: number;
  onScroll: () => void;
  /** While printing, every day is drawn. */
  printing: boolean;
  renderRow: (row: TimelineRow) => ReactNode;
};

/** The days whose header and lines are drawn: those in view and one width on both sides; all of them without a width. */
function drawnDays({ view, rangeStart, rangeEnd, daysShown }: Calendar, all: boolean) {
  if (!view || all) return { start: rangeStart, end: rangeEnd };
  // In steps of one width, so scrolling a little draws nothing again.
  const step = Math.max(1, daysShown);
  const from = rangeStart + Math.floor((view.first - rangeStart) / step) * step;
  return { start: Math.max(rangeStart, from - step), end: Math.min(rangeEnd, from + 3 * step) };
}

const overlaps = (cell: HeaderCell, days: { start: number; end: number }) => cell.start <= days.end && cell.start + cell.days > days.start;

/**
 * The scrolling calendar: a header of two levels, the days behind the rows,
 * the line of today and the rows. The title column stays on the left and the
 * header on top.
 */
export function TimelineCalendar({
  calendar, label, corner, today, rowHeight, showBusy, counted, items, from, to, onScroll, printing, renderRow,
}: Readonly<Props>) {
  const { t, language } = useI18n();
  const { scrollRef, labelWidth, divider, trackWidth, rangeStart, rangeEnd, pxPerDay, base, view } = calendar;
  const days = drawnDays(calendar, printing);
  const height = headerHeight(showBusy);

  // TL-NFR-01: the header can hold hundreds of cells, so they are built once per zoom and drawn only near the days in view.
  const header = useMemo(() => headerCells({ start: rangeStart, end: rangeEnd }, base, pxPerDay),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rangeStart, rangeEnd, base, pxPerDay, language]);
  const busy = useMemo(() => (showBusy ? busyCounts(counted, header.bottom) : []), [showBusy, counted, header.bottom]);
  const busiest = Math.max(1, ...busy);

  const cells = useMemo(() => {
    const at = (cell: HeaderCell) => ({ left: (cell.start - rangeStart) * pxPerDay, width: cell.days * pxPerDay });
    const near = { start: days.start, end: days.end };
    const holdsToday = (cell: HeaderCell) => cell.start <= today && today < cell.start + cell.days;
    const bottom = header.bottom.filter((cell) => overlaps(cell, near));
    const weekend = (cell: HeaderCell) => base === 'day' && [0, 6].includes(dayToDate(cell.start).getDay());
    return {
      dates: [
        ...(base === 'day' ? header.top.filter((cell) => overlaps(cell, near)).map((cell) => (
          <div key={cell.key} className="vm-timeline__date vm-timeline__date--weekday" style={at(cell)}>{cell.label}</div>
        )) : []),
        ...bottom.map((cell) => (
          <div key={cell.key} className={`vm-timeline__date vm-timeline__date--bottom${holdsToday(cell) ? ' vm-timeline__date--today' : ''}`}
            aria-current={holdsToday(cell) ? 'date' : undefined} style={at(cell)}>
            <span>{cell.label}</span>
          </div>
        )),
      ],
      grid: [
        ...bottom.map((cell) => (
          <div key={cell.key} className={`vm-timeline__grid-tick${weekend(cell) ? ' vm-timeline__grid-tick--weekend' : ''}`} style={at(cell)} />
        )),
        ...header.top.filter((cell) => base !== 'day' && overlaps(cell, near)).map((cell) => (
          <div key={cell.key} className="vm-timeline__grid-major" style={{ left: at(cell).left }} />
        )),
      ],
    };
  }, [header, rangeStart, pxPerDay, base, today, days.start, days.end]);

  // The name of a period stands where its part in view starts, and only when that part has room for it (FR-124-12).
  const periods = base === 'day' ? null : header.top.filter((cell) => overlaps(cell, days)).map((cell) => {
    const start = view ? Math.max(cell.start, view.first) : cell.start;
    const room = (cell.start + cell.days - start) * pxPerDay;
    return (
      <div key={cell.key} className="vm-timeline__date vm-timeline__date--period"
        style={{ left: (start - rangeStart) * pxPerDay, width: Math.max(0, room) }}>
        {widthOf(cell.label) + 8 <= room ? cell.label : ''}
      </div>
    );
  });

  const busyCells = showBusy && header.bottom.map((cell, index) => (overlaps(cell, days) ? (
    <div
      key={`busy-${cell.key}`}
      className="vm-timeline__busy"
      title={t('{count} unfinished in this period', { count: busy[index] })}
      style={{
        left: (cell.start - rangeStart) * pxPerDay,
        width: cell.days * pxPerDay,
        background: busy[index] ? `color-mix(in srgb, var(--progress-mid) ${Math.round(12 + (busy[index] / busiest) * 58)}%, transparent)` : 'transparent',
      }}
    >
      {busy[index] && cell.days * pxPerDay >= 18 ? busy[index] : ''}
    </div>
  ) : null));

  const seesToday = today >= rangeStart && today <= rangeEnd;
  return (
    <div ref={scrollRef} role="region" aria-label={label} onScroll={onScroll} className="vm-timeline__scroll"
      style={{ scrollPaddingLeft: labelWidth, scrollPaddingTop: height }}>
      <div className="vm-timeline__canvas" style={{ width: labelWidth + trackWidth }}>
        <div className="vm-timeline__header" style={{ height }}>
          <div className="vm-timeline__corner" style={{ width: labelWidth }}>
            <span>{corner}</span>
            {showBusy && <span className="vm-timeline__corner-busy">{t('Busy (unfinished work)')}</span>}
          </div>
          <div className="vm-timeline__track" style={{ minWidth: trackWidth }}>
            {periods}
            {cells.dates}
            {busyCells}
          </div>
        </div>

        {/* Full-height divider between the title column and the days: drag it, or use the arrow keys. */}
        <div className="vm-timeline__divider">
          <div className="vm-timeline__divider-place" style={{ width: labelWidth }}>
            <button
              type="button"
              aria-label={t('Resize title column')}
              title={t('Drag to resize title column (double-click to reset)')}
              className="vm-timeline__resizer"
              onPointerDown={divider.onResizerPointerDown}
              onKeyDown={divider.onResizerKeyDown}
              onDoubleClick={divider.resetLabelWidth}
            />
          </div>
        </div>

        <div aria-hidden="true" className="vm-timeline__grid" style={{ top: height, left: labelWidth }}>
          {cells.grid}
          {/* FR-124-13: the day itself is tinted, and a line runs through all rows. */}
          {seesToday && base === 'day' && <div className="vm-timeline__today-column" style={{ left: (today - rangeStart) * pxPerDay, width: pxPerDay }} />}
        </div>
        {seesToday && (
          <div aria-hidden="true" className="vm-timeline__today-line" style={{ top: height, left: labelWidth + (today - rangeStart + 0.5) * pxPerDay - 1 }} />
        )}

        <div style={{ height: from * rowHeight }} />
        {items.slice(from, to).map((item) => (item.type === 'group' ? (
          <h3 key={item.key} className="vm-timeline__group" style={{ height: rowHeight }}><span>{item.label}</span></h3>
        ) : renderRow(item.row)))}
        <div style={{ height: (items.length - to) * rowHeight }} />
      </div>
    </div>
  );
}
