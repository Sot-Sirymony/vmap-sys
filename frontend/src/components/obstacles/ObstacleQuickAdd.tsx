import { FormEvent, useRef, useState } from 'react';
import Box from '@mui/material/Box';
import FormControl from '@mui/material/FormControl';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { tr } from '../../i18n/translate';
import type { VisionStep } from '../../types/vision';
import { useSaveNumber } from '../../hooks/useSaveNumber';

/** How many recent steps the quick add offers. */
const RECENT_STEPS = 30;

/**
 * V80 (FR-80-06, D-80-1): record a blocker in one line. What is blocking you, the step it holds up, and Add (the
 * page's one solid button). Enter adds; the text clears and keeps focus, the step stays chosen for the next one.
 */
export function ObstacleQuickAdd({ steps, saving, onAdd }: Readonly<{
  steps: VisionStep[];
  saving: boolean;
  /** Resolves true when the obstacle was added. */
  onAdd: (title: string, stepId: number, saveNumber: string) => Promise<boolean>;
}>) {
  const [title, setTitle] = useState('');
  const [stepId, setStepId] = useState('');
  const saveNumber = useSaveNumber();
  const input = useRef<HTMLInputElement>(null);
  // Recent steps first, open ones only.
  const choices = steps.filter((step) => !step.archived && step.status !== 'COMPLETED')
    .sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''))
    .slice(0, RECENT_STEPS);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!title.trim() || !stepId) {
      return;
    }
    if (await onAdd(title.trim(), Number(stepId), saveNumber.of())) {
      saveNumber.renew();
      setTitle('');
      input.current?.focus();
    }
  }

  return (
    <Box component="form" className="obstacle-quick-add" aria-label={tr('Add an obstacle')} onSubmit={(event: FormEvent) => void submit(event)}>
      <Box sx={{ flex: '2 1 260px', minWidth: 0 }}>
        <Input inputRef={input} aria-label={tr('What is blocking you?')} value={title} maxLength={220}
          placeholder={tr('What is blocking you? For example: I don\'t know how to file taxes')}
          onChange={(event) => {
            // V118: an emptied line is a new obstacle.
            if (!event.target.value.trim()) saveNumber.renew();
            setTitle(event.target.value);
          }} />
      </Box>
      <FormControl size="small" sx={{ flex: '1 1 200px', minWidth: 0 }}>
        <Select SelectDisplayProps={{ 'aria-label': tr('Which step does it block?') }} displayEmpty value={stepId}
          onChange={(event) => setStepId(event.target.value)}>
          <MenuItem value="">{choices.length ? tr('Which step does it block?') : tr('Add a step first')}</MenuItem>
          {choices.map((step) => <MenuItem value={String(step.id)} key={step.id}>{step.title}</MenuItem>)}
        </Select>
      </FormControl>
      <Button type="submit" disabled={saving || !title.trim() || !stepId}>{tr('Add')}</Button>
    </Box>
  );
}
