import { useMemo, useState, type ReactNode } from 'react';
import { Button } from '../common/Button';
import { RecordCode } from '../common/RecordCode';
import { StatusBadge } from '../common/StatusBadge';
import { useI18n } from '../../i18n/I18nContext';
import type { TimelineMarker, TimelineRow, UndatedRow } from '../../utils/timeline';
import { weekEndDay } from './timeline/timelineScale';
import { LevelIcon } from './timeline/barLook';
import { KIND_LABEL, shortDay } from './timeline/timelineText';
import type { TimelineWork } from './timeline/useTimelineWork';
import { TickBox } from './tree/TreeCells';
import { UndatedItem } from './timeline/UndatedBanner';

type SharedProps = {
  rows: TimelineRow[];
  onOpen: (row: TimelineRow) => void;
  /** Optional per-row actions (add, edit, archive, restore). */
  renderActions?: (row: TimelineRow) => ReactNode;
};

type AgendaGroup = 'late' | 'earlier' | 'week' | 'next' | 'later';
type AgendaEntry = { key: string; day: number; row?: TimelineRow; marker?: TimelineMarker };

const GROUP_TITLE: Record<Exclude<AgendaGroup, 'earlier'>, string> = {
  late: 'Late',
  week: 'This week',
  next: 'Next week',
  later: 'Later',
};

/**
 * V49 (FR-49-14): on a phone, the timeline as a list grouped by when things
 * are due: Late first, then This week, Next week and Later, then Undated.
 * Each row says its date in words ("Due Fri, Dec 20 · 2 days late"); a tap
 * opens the record drawer, where its dates can be changed. Past items that
 * are not late (completed, or a worked-out date) are folded behind one button.
 * V124 (FR-124-31): the card has the level's icon, the status as a chip and the
 * tick circle of a task.
 */
export function TimelineAgenda({
  rows, markers, markerText, today, onOpen, renderActions, undated = [], work, readOnly = false, onSetDate,
}: SharedProps & { readOnly?: boolean; onSetDate?: (item: UndatedRow, date: string) => Promise<void>; markers: TimelineMarker[]; markerText: (marker: TimelineMarker) => string; today: number; undated?: UndatedRow[]; work?: TimelineWork }) {
  const { t } = useI18n();
  const [showEarlier, setShowEarlier] = useState(false);
  const weekEnd = weekEndDay(today);

  const groups = useMemo(() => {
    const result: Record<AgendaGroup, AgendaEntry[]> = { late: [], earlier: [], week: [], next: [], later: [] };
    const place = (entry: AgendaEntry, late: boolean) => {
      if (late) result.late.push(entry);
      else if (entry.day < today) result.earlier.push(entry);
      else if (entry.day <= weekEnd) result.week.push(entry);
      else if (entry.day <= weekEnd + 7) result.next.push(entry);
      else result.later.push(entry);
    };
    for (const row of rows) place({ key: row.key, day: row.end, row }, row.overdueDays > 0);
    for (const marker of markers) place({ key: marker.key, day: marker.day, marker }, false);
    for (const list of Object.values(result)) list.sort((a, b) => a.day - b.day || a.key.localeCompare(b.key));
    return result;
  }, [rows, markers, today, weekEnd]);

  const nothing = rows.length === 0 && markers.length === 0 && undated.length === 0;
  if (nothing) {
    return <p className="muted">{t('Nothing with a date yet.')}</p>;
  }

  const whenText = (row: TimelineRow) => {
    const date = shortDay(row.end);
    const parts = [row.kind === 'task' ? t('Due {date}', { date }) : t('Ends {date}', { date })];
    if (row.overdueDays > 0) parts.push(t('{days} day(s) late', { days: row.overdueDays }));
    return parts.join(' · ');
  };

  const name = (item: { kind: TimelineRow['kind']; code?: string | null; title: string; id: number }) => {
    const words = (
      <>
        <span className="sr-only">{t(KIND_LABEL[item.kind])} </span>
        {item.code && <><span className="vm-row-code"><RecordCode code={item.code} /></span><span className="sr-only"> · </span></>}
        <span className={`vm-list__name vm-list__name--${item.kind}`}>{item.title}</span>
      </>
    );
    // V108 (FR-108-29): on a shared plan a name opens nothing, so it is no button.
    return readOnly ? <span className="vm-list__title vm-list__title--plain">{words}</span>
      : <button type="button" className="vm-list__title" onClick={() => onOpen(item as TimelineRow)}>{words}</button>;
  };

  const rowItem = (row: TimelineRow) => (
    <>
      {work && row.kind === 'task' && !row.archived
        ? <TickBox title={row.title} checked={work.ticks.ticking.get(row.id) ?? row.status === 'COMPLETED'} onChange={(done) => work.ticks.tick(row.id, done)} />
        : <span className="vm-list__icon"><LevelIcon kind={row.kind} /></span>}
      <div className="vm-list__text">
        {name(row)}
        <div className="vm-list__facts">
          <span className={row.overdueDays > 0 ? 'vm-list__late' : undefined}>{whenText(row)}</span>
          <StatusBadge status={row.status} />
          {row.resting && row.kind !== 'dream' && <span className="map-marker">{t('Paused')}</span>}
          <span>{row.progress}%</span>
          {row.blocked && row.status !== 'BLOCKED' && <span className="map-marker map-marker--blocked">{t('Blocked')}</span>}
        </div>
      </div>
      {renderActions && <div className="vm-list__actions">{renderActions(row)}</div>}
    </>
  );

  const entryItem = ({ key, row, marker }: AgendaEntry) => (
    <li key={key} data-row-key={key}>{row ? rowItem(row) : <span className="vm-list__marker">{marker ? markerText(marker) : ''}</span>}</li>
  );

  const section = (key: string, title: string, children: ReactNode) => (
    <section key={key} className={`vm-list__group vm-list__group--${key}`} aria-label={title}>
      <h3>{title}</h3>
      <ul>{children}</ul>
    </section>
  );

  return (
    <div className="vm-list">
      {(['late', 'week', 'next', 'later'] as const).map((group) => (groups[group].length > 0
        ? section(group, `${t(GROUP_TITLE[group])} (${groups[group].length})`, groups[group].map(entryItem))
        : null))}
      {undated.length > 0 && section('undated', `${t('Undated')} (${undated.length})`, undated.map((item) => (
        // V112 (FR-112-29): on a phone an item gets its date right here.
        onSetDate && !readOnly ? <UndatedItem key={item.key} item={item} readOnly={readOnly} onOpen={(target) => onOpen(target as unknown as TimelineRow)} onSetDate={onSetDate} />
        : <li key={item.key}>
          <span className="vm-list__icon"><LevelIcon kind={item.kind} /></span>
          <div className="vm-list__text">{name(item)}</div>
        </li>
      )))}
      {groups.earlier.length > 0 && (
        <Button variant="secondary" onClick={() => setShowEarlier((value) => !value)}>
          {showEarlier ? t('Hide earlier') : t('Show earlier ({count})', { count: groups.earlier.length })}
        </Button>
      )}
      {showEarlier && groups.earlier.length > 0 && section('earlier', t('Earlier'), groups.earlier.map(entryItem))}
    </div>
  );
}
