import { useId } from 'react';
import Box from '@mui/material/Box';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormLabel from '@mui/material/FormLabel';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import { tr } from '../../i18n/translate';
import { Button } from '../common/Button';

/**
 * V76 (FR-76-04, FR-76-27): the user's own check that the steps reach the
 * goal, or that the tasks finish the step. Kept in the draft; it never blocks.
 */
export function CoverQuestion({ question, answer, addLabel, suggestLabel, testId, aiReady, busy, onAnswer, onAdd, onSuggest }: Readonly<{
  question: string;
  answer?: '' | 'YES' | 'NOT_YET' | null;
  addLabel: string;
  suggestLabel: string;
  testId: string;
  aiReady: boolean;
  busy: boolean;
  onAnswer: (answer: 'YES' | 'NOT_YET') => void;
  onAdd: () => void;
  onSuggest: () => void;
}>) {
  const id = useId();
  return (
    <Box data-testid={testId} sx={{ display: 'grid', gap: 0.5, pt: 1, borderTop: 1, borderColor: 'divider' }}>
      <FormControl>
        <FormLabel id={id} sx={{ typography: 'body2', overflowWrap: 'anywhere' }}>{question}</FormLabel>
        <RadioGroup row aria-labelledby={id} value={answer || ''} onChange={(event) => onAnswer(event.target.value as 'YES' | 'NOT_YET')}>
          <FormControlLabel value="YES" control={<Radio size="small" />} label={tr('Yes')} />
          <FormControlLabel value="NOT_YET" control={<Radio size="small" />} label={tr('Not yet')} />
        </RadioGroup>
      </FormControl>
      {answer === 'NOT_YET' && (
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
          <Button variant="secondary" onClick={onAdd}>{addLabel}</Button>
          {aiReady && <Button variant="secondary" disabled={busy} onClick={onSuggest}>{suggestLabel}</Button>}
        </Box>
      )}
    </Box>
  );
}
