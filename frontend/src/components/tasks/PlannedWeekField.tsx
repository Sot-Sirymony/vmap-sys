import { useId, useState } from 'react';
import { tr } from '../../i18n/translate';
import { Button } from '../common/Button';
import { addDays, mondayOf } from '../../utils/growthContent';
import { localDateIso, personNow } from '../../utils/localDate';

type Props = {
  /** The planned Monday, or '' when not planned. */
  value: string;
  /** The task's due date, for the hint while no week is planned. */
  dueDate?: string | null;
  /** Gets a Monday, or '' to clear. */
  onChange: (next: string) => void;
  disabled?: boolean;
};

/** The Monday of this week, by the user's own calendar. */
export function thisMonday(now: Date = personNow()) {
  return mondayOf(localDateIso(now));
}

/**
 * V68 GM-FR-02: Planned week (optional). Four choices: This week, Next week,
 * Pick a week… (any day picked saves its Monday) and Clear. While empty it
 * says which week the due date puts the task in.
 */
export function PlannedWeekField({ value, dueDate, onChange, disabled }: Props) {
  const [picking, setPicking] = useState(false);
  const pickerId = useId();
  const monday = thisMonday();
  const hint = value
    ? tr('Week of {date}', { date: value })
    : dueDate
      ? tr('Uses the due date: Week of {date}', { date: mondayOf(dueDate) })
      : tr('Not planned');
  return (
    <span className="planned-week-field record-complex">
      <span className="row-actions">
        <Button type="button" variant={value === monday ? 'primary' : 'secondary'} aria-pressed={value === monday} disabled={disabled}
          onClick={() => onChange(monday)}>{tr('This week')}</Button>
        <Button type="button" variant={value === addDays(monday, 7) ? 'primary' : 'secondary'} aria-pressed={value === addDays(monday, 7)}
          disabled={disabled} onClick={() => onChange(addDays(monday, 7))}>{tr('Next week')}</Button>
        <Button type="button" variant="secondary" aria-expanded={picking} disabled={disabled}
          onClick={() => setPicking((open) => !open)}>{tr('Pick a week…')}</Button>
        {value && (
          <Button type="button" variant="text" disabled={disabled} onClick={() => onChange('')}>{tr('Clear')}</Button>
        )}
      </span>
      {picking && (
        <span className="row-actions">
          <label htmlFor={pickerId}>{tr('Any day in the week')}</label>
          <input id={pickerId} type="date" className="record-field-input" disabled={disabled}
            onChange={(event) => {
              if (event.target.value) {
                onChange(mondayOf(event.target.value));
                setPicking(false);
              }
            }} />
        </span>
      )}
      <span className="record-hint" role="status">{hint}</span>
    </span>
  );
}
