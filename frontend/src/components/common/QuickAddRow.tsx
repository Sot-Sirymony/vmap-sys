import { FormEvent, useState } from 'react';
import Card from '@mui/material/Card';
import FormControl from '@mui/material/FormControl';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import { Button } from './Button';
import { Input } from './Input';
import { tr } from '../../i18n/translate';
import { useSaveNumber } from '../../hooks/useSaveNumber';

type QuickAddRowProps = {
  /** Label for the parent select ("Dream", "Goal", "Step"). */
  parentLabel: string;
  parents: { value: string; label: string }[];
  parentValue: string;
  onParentChange: (value: string) => void;
  placeholder: string;
  /** Steps and tasks require a date (FR-64, business rule 5) — asked inline, not defaulted. */
  withDueDate?: boolean;
  /** Resolves to false when it was refused; the title then stays. V118: `saveNumber` is the number of this save. */
  onAdd: (title: string, dueDate: string | undefined, saveNumber: string) => Promise<boolean | void>;
};

/**
 * FR-22.1 list-page quick-add: pick the parent once, then type-and-Enter to
 * batch-create records with sensible defaults (priority Medium, status Not
 * Started). Everything else stays editable through the full form. Fields
 * that defaults cannot supply (a task's due date) are asked inline so
 * quick-add never bypasses validation (BR-16).
 */
export function QuickAddRow({ parentLabel, parents, parentValue, onParentChange, placeholder, withDueDate = false, onAdd }: QuickAddRowProps) {
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [busy, setBusy] = useState(false);
  const saveNumber = useSaveNumber();

  const ready = Boolean(title.trim() && parentValue && (!withDueDate || dueDate));

  /** An emptied row is a new one, so its next save has a number of its own. */
  function changeTitle(next: string) {
    if (!next.trim()) saveNumber.renew();
    setTitle(next);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!ready) {
      return;
    }
    setBusy(true);
    try {
      if (await onAdd(title.trim(), withDueDate ? dueDate : undefined, saveNumber.of()) !== false) {
        changeTitle('');
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    // `--open` once a title is typed: on a phone the parent and date fields
    // stay hidden until then, so quick-add is one line, not a whole screen.
    <Card className={`quick-add-row${title.trim() ? ' quick-add-row--open' : ''}`} component="form" onSubmit={(event: FormEvent) => void handleSubmit(event)}>
      <label>
        {tr(parentLabel)}
        <FormControl fullWidth size="small">
          <Select SelectDisplayProps={{ 'aria-label': tr(parentLabel) }} displayEmpty value={parentValue} onChange={(event) => onParentChange(event.target.value)}>
            <MenuItem value="" disabled><em>{tr('Select…')}</em></MenuItem>
            {parents.map((parent) => <MenuItem value={parent.value} key={parent.value}>{parent.label}</MenuItem>)}
          </Select>
        </FormControl>
      </label>
      <label className="quick-add-title">
        {tr('Quick add')}
        <Input value={title} onChange={(event) => changeTitle(event.target.value)} placeholder={placeholder} />
      </label>
      {withDueDate && (
        <label>
          {tr('Due date')}
          <Input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} />
        </label>
      )}
      <Button type="submit" variant="secondary" disabled={busy || !ready}>
        {busy ? tr('Adding...') : tr('Add')}
      </Button>
    </Card>
  );
}
