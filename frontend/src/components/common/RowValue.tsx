import { useState, type KeyboardEvent, type ReactNode } from 'react';
import { Link } from 'react-router';
import { ChevronDown, X } from 'lucide-react';
import IconButton from '@mui/material/IconButton';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Popover from '@mui/material/Popover';
import useMediaQuery from '@mui/material/useMediaQuery';
import { ICON_SIZE } from '../../design/sizes';
import type { RowChange, RowNote, RowPhase } from '../../hooks/useRowChange';
import type { RecordField } from '../../api/recordChangeApi';
import { tr } from '../../i18n/translate';
import { formatDay } from '../../utils/formatDay';
import { addDays } from '../../utils/growthContent';
import { localDateIso } from '../../utils/localDate';
import type { ValueOption } from '../../utils/recordChanges';
import { BottomSheet } from './BottomSheet';
import { Button } from './Button';
import { RelativeDate } from './RelativeDate';
import './RowValue.css';

const PHONE = '(max-width:599.95px)';

/**
 * The button's name is its field and record, then exactly what it shows, so that
 * what is heard holds what is seen (WCAG 2.5.3).
 */
function Named({ field, title, children }: Readonly<{ field: string; title: string; children: ReactNode }>) {
  return (
    <>
      <span className="sr-only">{`${tr('{field} of {title}:', { field, title })} `}</span>
      {children}
      <span className="sr-only">{`. ${tr('Change it')}`}</span>
    </>
  );
}

/** FR-103-25: a quiet word beside the value. V116 (FR-116-02): the message with Undo says "saved", so this word is only seen. */
export function Phase({ phase }: Readonly<{ phase?: RowPhase }>) {
  return phase ? <span className="row-value-phase" role={phase === 'saving' ? 'status' : undefined}>{phase === 'saving' ? tr('Saving…') : tr('Saved')}</span> : null;
}

function Choices({ options, value, onChoose }: Readonly<{ options: ValueOption[]; value: string; onChoose: (value: string) => void }>) {
  return (
    <div className="row-value-choices">
      {options.map((option) => (
        <button key={option.value} type="button" className="row-value-choice" aria-pressed={option.value === value} onClick={() => onChoose(option.value)}>
          {option.label}
          {option.value === value && <span className="status-menu-now">{tr('(now)')}</span>}
        </button>
      ))}
    </div>
  );
}

/**
 * V103 (FR-103-20, FR-103-22): the badge of a priority, severity or status as a
 * button that opens its choices; on a phone, in a sheet (FR-103-24).
 */
export function ValueButton({ field, title, value, options, onChoose, phase, shortcut = 'p', children }: Readonly<{
  /** "Priority", "Severity", "Status" or "Stage", translated. */
  field: string;
  title: string;
  value: string;
  options: ValueOption[];
  onChoose: (value: string) => void;
  phase?: RowPhase;
  /** V103 (FR-103-29): the key that opens it from the row. */
  shortcut?: 's' | 'p';
  /** The badge. */
  children: ReactNode;
}>) {
  const phone = useMediaQuery(PHONE);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const choose = (next: string) => {
    setAnchor(null);
    if (next !== value) onChoose(next);
  };
  return (
    <span className="row-value">
      <button type="button" className="record-status-button status-menu-button row-value-button" data-row-action={shortcut} aria-haspopup={phone ? 'dialog' : 'menu'}
        aria-expanded={anchor !== null} onClick={(event) => setAnchor(event.currentTarget)}>
        <Named field={field} title={title}>{children}</Named>
        <ChevronDown size={ICON_SIZE.inline} aria-hidden="true" />
      </button>
      <Phase phase={phase} />
      {anchor && !phone && (
        <Menu anchorEl={anchor} open onClose={() => setAnchor(null)}>
          {options.map((option) => (
            <MenuItem key={option.value} selected={option.value === value} onClick={() => choose(option.value)}>
              {option.label}
              {option.value === value && <span className="status-menu-now">{tr('(now)')}</span>}
            </MenuItem>
          ))}
        </Menu>
      )}
      {anchor && phone && (
        <BottomSheet open title={`${field}: ${title}`} onClose={() => setAnchor(null)}>
          <Choices options={options} value={value} onChoose={choose} />
        </BottomSheet>
      )}
    </span>
  );
}

function nextMonday(today: string) {
  const day = new Date(`${today}T00:00:00Z`).getUTCDay();
  return addDays(today, ((8 - day) % 7) || 7);
}

function DateChoices({ field, date, optional, onChoose }: Readonly<{
  field: string;
  date: string | null;
  optional: boolean;
  onChoose: (date: string | null) => void;
}>) {
  const [typed, setTyped] = useState(date ?? '');
  const today = localDateIso();
  const quick: [string, string][] = [
    [tr('Today'), today],
    [tr('Tomorrow'), addDays(today, 1)],
    [tr('Next Monday'), nextMonday(today)],
    [tr('A week later'), addDays(date ?? today, 7)],
  ];
  // V103 (FR-103-29): the arrow keys go through the choices.
  function move(event: KeyboardEvent<HTMLDivElement>) {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    const choices = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('.row-value-choice'));
    const at = choices.indexOf(document.activeElement as HTMLButtonElement);
    if (!step || at === -1) return;
    event.preventDefault();
    choices[(at + step + choices.length) % choices.length].focus();
  }
  return (
    <div className="row-value-dates" role="group" aria-label={field} onKeyDown={move}>
      <p className="field-hint">{date ? formatDay(date) : tr('No date')}</p>
      {quick.map(([label, value], index) => (
        <button key={label} type="button" className="row-value-choice" autoFocus={index === 0} onClick={() => onChoose(value)}>{label}</button>
      ))}
      <form className="row-value-typed" onSubmit={(event) => {
        event.preventDefault();
        if (typed) onChoose(typed);
      }}>
        <input type="date" className="record-field-input" aria-label={field} value={typed} onChange={(event) => setTyped(event.target.value)} />
        <Button type="submit" variant="secondary">{tr('Set')}</Button>
      </form>
      {optional && date && <button type="button" className="row-value-choice" onClick={() => onChoose(null)}>{tr('No date')}</button>}
    </div>
  );
}

/** V103 (FR-103-21): the date of a row as a button that opens quick choices and a date field. */
export function DateButton({ field, title, date, completed, optional, onChoose, phase, also, empty, words }: Readonly<{
  /** "Due date" or "Target date", translated. */
  field: string;
  title: string;
  date: string | null | undefined;
  completed: boolean;
  optional: boolean;
  onChoose: (date: string | null) => void;
  phase?: RowPhase;
  /** FR-103-24: on a phone the sheet also offers the priority, which the card may not show. */
  also?: { field: string; value: string; options: ValueOption[]; onChoose: (value: string) => void };
  /** V122: shown instead of "No date" where a column holds many of them. */
  empty?: ReactNode;
  /** V108: words on the button instead of the date, where the date stands beside it. */
  words?: string;
}>) {
  const phone = useMediaQuery(PHONE);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const value = date ?? null;
  const choose = (next: string | null) => {
    setAnchor(null);
    if (next !== value) onChoose(next);
  };
  return (
    <span className="row-value">
      <button type="button" className="record-status-button status-menu-button row-value-button" data-row-action="d" aria-haspopup="dialog" aria-expanded={anchor !== null}
        onClick={(event) => setAnchor(event.currentTarget)}>
        <Named field={field} title={title}>
          {words ?? (value ? <RelativeDate date={value} completed={completed} /> : <span className="muted">{empty ?? tr('No date')}</span>)}
        </Named>
        <ChevronDown size={ICON_SIZE.inline} aria-hidden="true" />
      </button>
      <Phase phase={phase} />
      {anchor && !phone && (
        <Popover anchorEl={anchor} open onClose={() => setAnchor(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
          slotProps={{ paper: { role: 'dialog', 'aria-label': `${field}: ${title}` } }}>
          <DateChoices field={field} date={value} optional={optional} onChoose={choose} />
        </Popover>
      )}
      {anchor && phone && (
        <BottomSheet open title={`${field}: ${title}`} onClose={() => setAnchor(null)}>
          <DateChoices field={field} date={value} optional={optional} onChoose={choose} />
          {also && (
            <>
              <h3 className="row-value-heading">{also.field}</h3>
              <Choices options={also.options} value={also.value} onChoose={(next) => {
                setAnchor(null);
                if (next !== also.value) also.onChoose(next);
              }} />
            </>
          )}
        </BottomSheet>
      )}
    </span>
  );
}

/** FR-103-26: why a change was not made, with the way on. It stays until it is closed. */
export function RowNoteLine({ note, onClose }: Readonly<{ note: RowNote | undefined; onClose: () => void }>) {
  if (!note) return null;
  return (
    <div className={`row-note row-note--${note.tone}`} role={note.tone === 'error' ? 'alert' : 'status'}>
      <span>{note.text}</span>
      {note.retry && <Button type="button" variant="text" onClick={note.retry}>{tr('Try again')}</Button>}
      {note.wayOut?.to && <Link to={note.wayOut.to}>{note.wayOut.label}</Link>}
      {note.wayOut?.onClick && <Button type="button" variant="text" onClick={note.wayOut.onClick}>{note.wayOut.label}</Button>}
      <IconButton size="small" aria-label={tr('Dismiss')} onClick={onClose}><X size={ICON_SIZE.inline} aria-hidden /></IconButton>
    </div>
  );
}

/** A badge in a list that changes its value where it stands; plain where it cannot change. */
export function ValueCell({ row, id, field, label, title, value, options, locked, badge }: Readonly<{
  row: RowChange;
  id: number;
  field: RecordField;
  label: string;
  title: string;
  value: string;
  options: ValueOption[];
  locked: boolean;
  badge: (value: string) => ReactNode;
}>) {
  const shown = row.shown(id, field, value);
  if (locked) return <>{badge(shown)}</>;
  return (
    <ValueButton field={label} title={title} value={shown} options={options} phase={row.phase(id, field)} shortcut={field === 'STATUS' ? 's' : 'p'}
      onChoose={(next) => void row.change(id, field, next)}>
      {badge(shown)}
    </ValueButton>
  );
}

/** The due or target date of a row; completed and archived records show it as text (D-103-4). */
export function DateCell({ row, id, label, title, date, completed, archived, optional, priority, empty }: Readonly<{
  row: RowChange;
  id: number;
  label: string;
  title: string;
  date: string | null | undefined;
  completed: boolean;
  archived: boolean;
  optional: boolean;
  /** For the phone sheet (FR-103-24). */
  priority?: { value: string; options: ValueOption[] };
  empty?: ReactNode;
}>) {
  const shown = row.shown(id, 'DATE', date ?? null);
  if ((completed || archived) && empty && !shown) return <>{empty}</>;
  if (completed || archived) return <RelativeDate date={shown ?? undefined} completed={completed} />;
  return (
    <DateButton field={label} title={title} date={shown} completed={completed} optional={optional} phase={row.phase(id, 'DATE')} empty={empty}
      onChoose={(next) => void row.change(id, 'DATE', next)}
      also={priority && { field: tr('Priority'), ...priority, onChoose: (next) => void row.change(id, 'PRIORITY', next) }} />
  );
}
