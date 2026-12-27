import { Fragment, type ReactNode } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { RecordCode } from '../../common/RecordCode';
import { optionsFromLabels } from '../../common/FilterSelect';
import { DateButton, DateCell, Phase, RowNoteLine, ValueCell } from '../../common/RowValue';
import { StatusBadge } from '../../common/StatusBadge';
import { StatusMenuButton } from '../../common/StatusMenuButton';
import { ICON_SIZE } from '../../../design/sizes';
import { useI18n } from '../../../i18n/I18nContext';
import type { WorkStatus } from '../../../types/vision';
import { dreamStatusLabels } from '../../../utils/enumLabels';
import type { TimelineRow } from '../../../utils/timeline';
import { TickBox } from '../tree/TreeCells';
import { Highlight } from '../tree/TreeRowParts';
import { LevelIcon } from './barLook';
import { KIND_LABEL, barDay } from './timelineText';
import type { TimelineWork, WorkRecord } from './useTimelineWork';

type Props = {
  rows: TimelineRow[];
  caption: string;
  expanded: Set<string>;
  onToggle: (key: string) => void;
  find: string;
  /** The match that Find stands on. */
  currentKey?: string;
  readOnly: boolean;
  onOpen: (row: TimelineRow) => void;
  /** Optional per-row actions (add, edit, archive, restore). */
  renderActions?: (row: TimelineRow) => ReactNode;
  /** When given, start, due date and status are changed in their cells. */
  work?: TimelineWork;
};

/** A date the calendar worked out: told as such, and never mixed up with one of the item's own. */
function WorkedOut({ day }: Readonly<{ day: number }>) {
  const { t } = useI18n();
  return <span className="muted">{barDay(day)} ({t('worked out')})</span>;
}

function PlainDate({ day, workedOut }: Readonly<{ day: number; workedOut: boolean }>) {
  return workedOut ? <WorkedOut day={day} /> : <>{barDay(day)}</>;
}

/** FR-124-23: the dates and the status of a row, changed where they stand. Completed and archived items show them as text (D-103-4). */
function EditableCells({ row, record, work }: Readonly<{ row: TimelineRow; record: WorkRecord; work: TimelineWork }>) {
  const { t } = useI18n();
  const completed = record.status === 'COMPLETED';
  const locked = completed || record.archived;
  const change = work.changes(row.kind);
  const { title } = record;
  return (
    <>
      <td>
        {locked ? <PlainDate day={row.start} workedOut={row.startWorkedOut !== null} /> : (
          // A start in the past is not late, so it is shown as a plain date.
          <DateButton field={t('Start date')} title={title} date={record.startDate} completed optional phase={work.starts.phase(row.key)}
            empty={<WorkedOut day={row.start} />} onChoose={(next) => void work.starts.change(row, record, next)} />
        )}
      </td>
      <td>
        {locked ? <PlainDate day={row.end} workedOut={row.endWorkedOut !== null} /> : (
          <DateCell row={change} id={row.id} label={row.kind === 'task' ? t('Due date') : t('Target date')} title={title} date={record.endDate}
            completed={false} archived={false} optional={row.kind !== 'task'} empty={<WorkedOut day={row.end} />} />
        )}
      </td>
      <td>
        {row.kind === 'dream' ? (
          <ValueCell row={change} id={row.id} field="STATUS" label={t('Status')} title={title} value={record.status}
            options={optionsFromLabels(dreamStatusLabels)} locked={record.archived} badge={(value) => <StatusBadge status={value} />} />
        ) : (
          <TableStatus row={row} record={record} work={work} />
        )}
      </td>
    </>
  );
}

function TableStatus({ row, record, work }: Readonly<{ row: TimelineRow; record: WorkRecord; work: TimelineWork }>) {
  const change = work.changes(row.kind);
  if (record.archived) return <StatusBadge status={record.status} />;
  return (
    <span className="row-value">
      <StatusMenuButton status={change.shown(row.id, 'STATUS', record.status) as WorkStatus} title={record.title} blockerReason={record.blockerReason}
        onStatus={(next) => work.changeStatus(row, next)} onBlock={row.kind === 'task' ? (reason) => work.block(row, reason) : undefined} />
      <Phase phase={change.phase(row.id, 'STATUS')} />
    </span>
  );
}

/** FR-103-26: why a change was not made, under its row. */
function RowNotes({ row, work, columns }: Readonly<{ row: TimelineRow; work: TimelineWork; columns: number }>) {
  const change = work.changes(row.kind);
  const note = change.note(row.id);
  const startNote = work.starts.note(row.key);
  if (!note && !startNote) return null;
  return (
    <tr className="row-note-row">
      <td colSpan={columns}>
        <RowNoteLine note={note} onClose={() => change.dismiss(row.id)} />
        <RowNoteLine note={startNote} onClose={() => work.starts.dismiss(row.key)} />
      </td>
    </tr>
  );
}

/**
 * TL-FR-47: the same rows as a table, for screen readers, for copying and for
 * changing dates without a mouse. V124 (FR-124-23): with the levels and the
 * folding of the calendar, and start, due date and status changed in place.
 */
export function TimelineTable({ rows, caption, expanded, onToggle, find, currentKey, readOnly, onOpen, renderActions, work }: Readonly<Props>) {
  const { t } = useI18n();
  const columns = renderActions ? 7 : 6;

  function item(row: TimelineRow) {
    const open = expanded.has(row.key);
    const name = `vm-row-title vm-row-title--${row.kind}`;
    return (
      <div className="vm-table__item" style={{ paddingLeft: row.depth * 16 }}>
        {row.hasChildren && (
          <button type="button" className="vm-timeline__toggle" aria-expanded={open}
            aria-label={open ? t('Collapse {title}', { title: row.title }) : t('Expand {title}', { title: row.title })} onClick={() => onToggle(row.key)}>
            {open ? <ChevronDown size={ICON_SIZE.control} aria-hidden="true" /> : <ChevronRight size={ICON_SIZE.control} aria-hidden="true" />}
          </button>
        )}
        {!row.hasChildren && (work && row.kind === 'task' && !row.archived
          ? <TickBox title={row.title} checked={work.ticks.ticking.get(row.id) ?? row.status === 'COMPLETED'} onChange={(done) => work.ticks.tick(row.id, done)} />
          : <span className="vm-timeline__toggle" aria-hidden="true" />)}
        <LevelIcon kind={row.kind} />
        <span className="sr-only">{t(KIND_LABEL[row.kind])} </span>
        {row.code && <span className="vm-row-code"><RecordCode code={row.code} /></span>}
        {readOnly
          ? <span className={name}><Highlight text={row.title} find={find} /></span>
          : <button type="button" className={name} onClick={() => onOpen(row)}><Highlight text={row.title} find={find} /></button>}
        {row.archived && <span>{t('(archived)')}</span>}
        {row.overdueDays > 0 && <span className="map-marker map-marker--late">{t('Late')}</span>}
      </div>
    );
  }

  return (
    <div className="vm-table">
      <table>
        <caption>{caption}</caption>
        <thead>
          <tr>
            <th scope="col">{t('Plan item')}</th>
            <th scope="col">{t('Start')}</th>
            <th scope="col">{t('Due')}</th>
            <th scope="col">{t('Status')}</th>
            <th scope="col" className="vm-table__number">{t('Progress')}</th>
            <th scope="col">{t('Owner')}</th>
            {renderActions && <th scope="col"><span className="sr-only">{t('Actions')}</span></th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const record = work?.recordOf(row);
            return (
              <Fragment key={row.key}>
                <tr data-row-key={row.key} className={`vm-table__row--${row.kind}${row.key === currentKey ? ' vm-table__row--current' : ''}`}>
                  <th scope="row">{item(row)}</th>
                  {work && record ? <EditableCells row={row} record={record} work={work} /> : (
                    <>
                      <td><PlainDate day={row.start} workedOut={row.startWorkedOut !== null} /></td>
                      <td><PlainDate day={row.end} workedOut={row.endWorkedOut !== null} /></td>
                      <td><StatusBadge status={row.status} /></td>
                    </>
                  )}
                  <td className="vm-table__number">{row.progress}%</td>
                  <td>{row.owner ?? ''}</td>
                  {renderActions && <td className="vm-table__actions">{renderActions(row)}</td>}
                </tr>
                {work && <RowNotes row={row} work={work} columns={columns} />}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
