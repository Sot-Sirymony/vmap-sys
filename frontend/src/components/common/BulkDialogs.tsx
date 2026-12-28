import { useState, type FormEvent, type ReactNode } from 'react';
import { tr } from '../../i18n/translate';
import { addDays } from '../../utils/growthContent';
import { localDateIso, personNow } from '../../utils/localDate';
import { fieldFailure } from '../../utils/formErrors';
import { useDialogAction } from '../../hooks/useDialogAction';
import { Button } from './Button';
import { Field } from './Field';
import { FormError } from './FormError';
import { FormErrorScope } from './formErrorScope';
import { Input } from './Input';
import { Modal } from './Modal';
import { Select } from './Select';
import { Textarea } from './Textarea';

/** V103 (FR-103-13 to FR-103-15): a question asked once for several records, before anything is sent. */
export function TextQuestion({ title, label, note, required, confirmLabel, onAnswer, onCancel }: Readonly<{
  title: string;
  label: string;
  note?: string;
  /** The answer may not be empty. */
  required: boolean;
  confirmLabel: string;
  onAnswer: (text: string) => void;
  onCancel: () => void;
}>) {
  const [text, setText] = useState('');
  const action = useDialogAction();
  function submit(event: FormEvent) {
    event.preventDefault();
    if (required && !text.trim()) {
      action.setFailure(fieldFailure({ answer: tr('Fill in this field.') }));
      return;
    }
    onAnswer(text.trim());
  }
  return (
    <Modal title={title} onClose={onCancel}>
      <FormErrorScope failure={action.failure}>
        <form className="stack-list" onSubmit={submit}>
          {note && <p>{note}</p>}
          <Field name="answer">
            {label}
            <Textarea value={text} maxLength={2000} autoFocus aria-label={label} onChange={(event) => setText(event.target.value)} />
          </Field>
          <FormError failure={action.failure} slow={action.slow} />
          <div className="row-actions dialog-actions">
            <Button type="submit">{confirmLabel}</Button>
            <Button type="button" variant="secondary" onClick={onCancel}>{tr('Cancel')}</Button>
          </div>
        </form>
      </FormErrorScope>
    </Modal>
  );
}

/** A question answered by one of a few buttons. */
export function ChoiceQuestion({ title, children, choices, onCancel }: Readonly<{
  title: string;
  children?: ReactNode;
  choices: { label: string; onClick: () => void }[];
  onCancel: () => void;
}>) {
  return (
    <Modal title={title} onClose={onCancel}>
      <div className="stack-list">
        {children}
        <div className="row-actions dialog-actions">
          {choices.map((choice, index) => (
            <Button key={choice.label} type="button" variant={index === 0 ? 'primary' : 'secondary'} onClick={choice.onClick}>{choice.label}</Button>
          ))}
          <Button type="button" variant="secondary" onClick={onCancel}>{tr('Cancel')}</Button>
        </div>
      </div>
    </Modal>
  );
}

/** FR-103-10: one date for all the selected records. */
export function DateForAllDialog({ onChoose, onCancel }: Readonly<{ onChoose: (date: string) => void; onCancel: () => void }>) {
  const [date, setDate] = useState(() => addDays(localDateIso(personNow()), 1));
  return (
    <Modal title={tr('Set a date for all')} onClose={onCancel}>
      <form className="stack-list" onSubmit={(event) => {
        event.preventDefault();
        if (date) onChoose(date);
      }}>
        <label>
          {tr('Date')}
          <Input type="date" value={date} required autoFocus onChange={(event) => setDate(event.target.value)} />
        </label>
        <div className="row-actions dialog-actions">
          <Button type="submit">{tr('Set date')}</Button>
          <Button type="button" variant="secondary" onClick={onCancel}>{tr('Cancel')}</Button>
        </div>
      </form>
    </Modal>
  );
}

/** FR-103-10: move each record's own date by a number of days or weeks. */
export function MoveByDialog({ onMove, onCancel }: Readonly<{ onMove: (days: number, label: string) => void; onCancel: () => void }>) {
  const [amount, setAmount] = useState('1');
  const [unit, setUnit] = useState<'days' | 'weeks'>('weeks');
  const [direction, setDirection] = useState<'later' | 'earlier'>('later');
  const count = Number(amount);
  const valid = Number.isInteger(count) && count >= 1 && count <= 999;
  return (
    <Modal title={tr('Move dates')} onClose={onCancel}>
      <form className="stack-list" onSubmit={(event) => {
        event.preventDefault();
        if (!valid) return;
        const days = count * (unit === 'weeks' ? 7 : 1) * (direction === 'later' ? 1 : -1);
        const text = unit === 'weeks' ? tr('{count} weeks', { count }) : tr('{count} days', { count });
        onMove(days, direction === 'later' ? tr('{amount} later', { amount: text }) : tr('{amount} earlier', { amount: text }));
      }}>
        <label>
          {tr('How many')}
          <Input type="number" min={1} max={999} value={amount} required autoFocus onChange={(event) => setAmount(event.target.value)} />
        </label>
        <label>
          {tr('Days or weeks')}
          <Select value={unit} onChange={(event) => setUnit(event.target.value as 'days' | 'weeks')}>
            <option value="days">{tr('Days')}</option>
            <option value="weeks">{tr('Weeks')}</option>
          </Select>
        </label>
        <label>
          {tr('Earlier or later')}
          <Select value={direction} onChange={(event) => setDirection(event.target.value as 'later' | 'earlier')}>
            <option value="later">{tr('Later')}</option>
            <option value="earlier">{tr('Earlier')}</option>
          </Select>
        </label>
        <div className="row-actions dialog-actions">
          <Button type="submit" disabled={!valid}>{tr('Move')}</Button>
          <Button type="button" variant="secondary" onClick={onCancel}>{tr('Cancel')}</Button>
        </div>
      </form>
    </Modal>
  );
}
