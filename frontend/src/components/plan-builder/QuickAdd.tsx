import { type ClipboardEvent, type KeyboardEvent, useState } from 'react';
import Box from '@mui/material/Box';
import TextField from '@mui/material/TextField';
import { tr } from '../../i18n/translate';
import type { DraftTask } from '../../types/vision';
import { Button } from '../common/Button';
import { tasksFromLines } from './draftModel';

/** V76 (FR-76-19): one task per line. Enter adds and keeps the cursor here; a pasted list adds one task per line. */
export function QuickAdd({ id, room, onAdd }: Readonly<{ id: string; room: number; onAdd: (tasks: DraftTask[]) => void }>) {
  const [text, setText] = useState('');
  const [note, setNote] = useState('');
  const add = (value: string) => {
    const { tasks, left } = tasksFromLines(value, room);
    if (tasks.length > 0) {
      onAdd(tasks);
    }
    setNote(left > 0 ? tr('Added {added}. {left} more line(s) were left out: 20 at a time, 40 for a step.', { added: tasks.length, left })
      : tasks.length > 1 ? tr('Added {count} tasks.', { count: tasks.length }) : '');
    setText('');
  };
  const onKeyDown = (event: KeyboardEvent) => {
    // Enter that finishes a word on a Khmer or other input keyboard is not an add.
    if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
      event.preventDefault();
      add(text);
    }
  };
  const onPaste = (event: ClipboardEvent) => {
    const pasted = event.clipboardData.getData('text');
    if (/\r?\n/.test(pasted.trim())) {
      event.preventDefault();
      add(text + pasted);
    }
  };
  return (
    <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
      <TextField size="small" fullWidth label={tr('One task per line')} value={text} id={id} disabled={room <= 0}
        helperText={<span role="status">{room <= 0 ? tr('This step has 40 new tasks, the most it can have.') : note || tr('Press Enter to add. You can paste a list.')}</span>}
        slotProps={{ htmlInput: { maxLength: 220, enterKeyHint: 'enter' } }}
        onChange={(event) => setText(event.target.value)} onKeyDown={onKeyDown} onPaste={onPaste} />
      <Button variant="secondary" disabled={!text.trim()} onClick={() => add(text)}>{tr('Add')}</Button>
    </Box>
  );
}
