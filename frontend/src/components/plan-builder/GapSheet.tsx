import { useState } from 'react';
import Box from '@mui/material/Box';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormLabel from '@mui/material/FormLabel';
import ListItemText from '@mui/material/ListItemText';
import MenuItem from '@mui/material/MenuItem';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { tr } from '../../i18n/translate';
import type { DraftGap, DraftGapHelper, ObstacleType } from '../../types/vision';
import { HELPER_CATEGORIES } from '../../utils/helperCategories';
import { obstacleTypeLabels } from '../../utils/enumLabels';
import { obstacleTypeHint } from '../../utils/obstacleTypeHints';
import { Button } from '../common/Button';
import { Loading } from '../common/Loading';
import { SuggestionRating } from '../ai/SuggestionRating';
import { MAX_NOTE, addIdeas } from './draftModel';
import { GapHelpers } from './GapHelpers';
import type { HelpChoices } from './helpChoices';
import { Sheet } from './Sheet';
import { fieldId } from './problems';
import { AiFailed } from '../ai/AiStateLine';
import { useAiAction } from './useAiAction';

/** The nine kinds, in the order of the Helpers pages (D-70-3). */
export const GAP_TYPES: ObstacleType[] = HELPER_CATEGORIES.map((category) => category.type);

type Props = {
  stepTitle: string;
  /** FR-76-25: the sheet's own title, for a task that can't start yet. */
  heading?: string;
  gap: DraftGap;
  choices: HelpChoices;
  token: string;
  /** Keeps the gap in the draft. */
  onSave: (gap: DraftGap) => void;
  onClose: () => void;
  /** FR-76-09: asks the AI for this gap; left out when AI is off. */
  onSuggest?: (gap: DraftGap) => Promise<{ ideas: DraftGapHelper[]; requestId?: number | null }>;
};

/**
 * V76 (FR-76-06, FR-76-07): one gap of a step: what kind, what exactly, could
 * it stop the step, and who or what can help. A dialog, or a bottom sheet on a
 * phone. Suggest helpers saves the gap first, so an answer is never lost.
 */
export function GapSheet({ stepTitle, heading, gap: initial, choices, token, onSave, onClose, onSuggest }: Readonly<Props>) {
  const [gap, setGap] = useState(initial);
  const [tried, setTried] = useState(false);
  const ai = useAiAction();
  const ready = !!gap.kind && !!gap.note.trim();
  const save = () => {
    setTried(true);
    if (ready) {
      onSave(gap);
      onClose();
    }
  };
  const suggest = () => {
    setTried(true);
    if (!ready || !onSuggest) {
      return;
    }
    onSave(gap);
    void ai.run('ideas', async (live) => {
      const answer = await onSuggest(gap);
      if (live()) {
        setGap((current) => {
          const next = addIdeas(current, answer.ideas);
          onSave(next);
          return next;
        });
      }
      return { requestId: answer.requestId };
    });
  };
  const suggestPart = onSuggest && (
    <Box sx={{ display: 'grid', gap: 0.5 }}>
      <Box><Button variant="secondary" disabled={ai.busy !== null} onClick={suggest}>{tr('Suggest helpers')}</Button></Box>
      {ai.busy && <Box><Loading /><Typography variant="caption" color="text.secondary">{tr('This can take up to 30 seconds.')}</Typography></Box>}
      {ai.error && <AiFailed message={ai.error} onRetry={suggest} />}
      <SuggestionRating key={ai.requestId ?? 'none'} token={token} requestId={ai.requestId} />
    </Box>
  );
  return (
    <Sheet title={heading ?? (stepTitle ? tr('What is missing for "{step}"?', { step: stepTitle }) : tr('What is missing?'))} onClose={onClose}>
      <Box sx={{ display: 'grid', gap: 2, pt: 1 }}>
        <TextField select size="small" required label={tr('What kind of thing is missing?')} value={gap.kind ?? ''}
          error={tried && !gap.kind}
          helperText={gap.kind ? obstacleTypeHint(gap.kind) : tried ? tr('Choose a kind.') : undefined}
          slotProps={{ select: { renderValue: (value) => obstacleTypeLabels[value as ObstacleType] } }}
          onChange={(event) => setGap({ ...gap, kind: event.target.value as ObstacleType })}>
          {GAP_TYPES.map((type) => (
            <MenuItem key={type} value={type} sx={{ whiteSpace: 'normal' }}>
              <ListItemText primary={obstacleTypeLabels[type]} secondary={obstacleTypeHint(type)} />
            </MenuItem>
          ))}
        </TextField>
        <TextField size="small" required label={tr('What exactly?')} value={gap.note} multiline id={fieldId(gap.key, 'gap')}
          error={tried && !gap.note.trim()}
          helperText={tried && !gap.note.trim() ? tr('Say what exactly is missing.') : tr('For example: a laptop for editing')}
          slotProps={{ htmlInput: { maxLength: MAX_NOTE } }} onChange={(event) => setGap({ ...gap, note: event.target.value })} />
        <FormControl>
          <FormLabel id={`${gap.key}-stop`}>{tr('Could it stop this step?')}</FormLabel>
          <RadioGroup aria-labelledby={`${gap.key}-stop`} value={gap.couldStop ? 'yes' : 'no'}
            onChange={(event) => setGap({ ...gap, couldStop: event.target.value === 'yes' })}>
            <FormControlLabel value="no" control={<Radio size="small" />} label={tr('No, it slows it')} />
            <FormControlLabel value="yes" control={<Radio size="small" />} label={tr('Yes, it could stop it')} />
          </RadioGroup>
        </FormControl>
        {gap.description?.trim() && <Typography variant="body2" color="text.secondary">{gap.description}</Typography>}
        {gap.solution?.trim() && (
          <Typography variant="body2" color="text.secondary">{tr('First way to handle it')}: {gap.solution}</Typography>
        )}
        {gap.kind && <GapHelpers gap={gap} kind={gap.kind} choices={choices} onChange={setGap} suggest={suggestPart} />}
      </Box>
      <Box sx={{ display: 'flex', gap: 1, position: 'sticky', bottom: 0, zIndex: 1, bgcolor: 'var(--style-card-bg)', py: 2 }}>
        <Button onClick={save}>{tr('Save gap')}</Button>
        <Button variant="secondary" onClick={onClose}>{tr('Cancel')}</Button>
      </Box>
    </Sheet>
  );
}
