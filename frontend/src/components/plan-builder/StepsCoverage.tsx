import { useId } from 'react';
import Box from '@mui/material/Box';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormLabel from '@mui/material/FormLabel';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import { tr } from '../../i18n/translate';
import type { DraftGoal } from '../../types/vision';
import { Button } from '../common/Button';

/** V76 (FR-76-04): the user's own check that the steps reach the goal. Kept in the draft; it never blocks. */
export function StepsCoverage({ goal, measure, aiReady, busy, onAnswer, onAddStep, onSuggest }: Readonly<{
  goal: DraftGoal;
  /** The goal's measure; its title when it has none. */
  measure: string;
  aiReady: boolean;
  busy: boolean;
  onAnswer: (answer: 'YES' | 'NOT_YET') => void;
  onAddStep: () => void;
  onSuggest: () => void;
}>) {
  const id = useId();
  const answer = goal.coverAnswer || '';
  return (
    <Box data-testid="steps-coverage" sx={{ display: 'grid', gap: 0.5, pt: 1, borderTop: 1, borderColor: 'divider' }}>
      <FormControl>
        <FormLabel id={id} sx={{ typography: 'body2', overflowWrap: 'anywhere' }}>
          {tr("When these steps are done, will '{measure}' be met?", { measure })}
        </FormLabel>
        <RadioGroup row aria-labelledby={id} value={answer} onChange={(event) => onAnswer(event.target.value as 'YES' | 'NOT_YET')}>
          <FormControlLabel value="YES" control={<Radio size="small" />} label={tr('Yes')} />
          <FormControlLabel value="NOT_YET" control={<Radio size="small" />} label={tr('Not yet')} />
        </RadioGroup>
      </FormControl>
      {answer === 'NOT_YET' && (
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
          <Button variant="secondary" onClick={onAddStep}>{tr('Add a step')}</Button>
          {aiReady && <Button variant="secondary" disabled={busy} onClick={onSuggest}>{tr('Suggest a step for this')}</Button>}
        </Box>
      )}
    </Box>
  );
}
