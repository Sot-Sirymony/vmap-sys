import { useState } from 'react';
import Box from '@mui/material/Box';
import MuiButton from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormLabel from '@mui/material/FormLabel';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import Typography from '@mui/material/Typography';
import { tr } from '../../i18n/translate';
import type { DraftGap, DraftGapHelper, DraftStep } from '../../types/vision';
import { obstacleTypeLabels } from '../../utils/enumLabels';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { MAX_GAPS, acceptedGaps, emptyGap } from './draftModel';
import { GapSheet } from './GapSheet';
import type { HelpChoices } from './helpChoices';
import { useOpenOnFocus } from './focus';
import { fieldId } from './problems';

/** FR-76-05: a gap in one line, such as "Missing: Money · could stop it · 2 helpers". */
export function gapLine(gap: DraftGap) {
  const count = (gap.helpers ?? []).length;
  return [
    gap.kind ? tr('Missing: {kind}', { kind: obstacleTypeLabels[gap.kind] }) : tr('Missing: choose a kind'),
    gap.couldStop ? tr('could stop it') : tr('slows it'),
    count === 0 ? tr('no helper yet') : count === 1 ? tr('1 helper') : tr('{count} helpers', { count }),
  ].join(' · ');
}

export type NeedsActions = {
  onAnswer: (answer: 'YES' | 'MISSING') => void;
  onSaveGap: (gap: DraftGap) => void;
  onApproveGap: (key: string) => void;
  onRemoveGap: (key: string) => void;
  /** FR-76-09: left out when AI is off. */
  onSuggest?: (gap: DraftGap) => Promise<{ ideas: DraftGapHelper[]; requestId?: number | null }>;
};

/**
 * V76 (FR-76-05, FR-76-06): "Does this step have everything it needs?" at the
 * end of a step, with its gaps one line each. A gap the AI suggested waits for
 * the participant; until then it is never added to the plan.
 */
export function StepNeeds({ step, title, choices, token, actions }: Readonly<{
  /** The step in the draft; left out for a step of the plan that has nothing new yet. */
  step?: DraftStep;
  title: string;
  choices: HelpChoices;
  token: string;
  actions: NeedsActions;
}>) {
  const [open, setOpen] = useState<DraftGap | null>(null);
  const [confirmYes, setConfirmYes] = useState(false);
  const [draftKey] = useState(() => emptyGap().key);
  const id = step?.key ?? draftKey;
  const gaps = step ? acceptedGaps(step) : [];
  const waiting = (step?.gaps ?? []).filter((gap) => !gaps.includes(gap));
  const answer = gaps.length > 0 ? 'MISSING' : step?.needsAnswer || '';
  const room = (step?.gaps ?? []).length < MAX_GAPS;
  const choose = (value: string) => {
    if (value === 'YES' && (step?.gaps ?? []).length > 0) {
      setConfirmYes(true);
    } else if (value === 'YES') {
      actions.onAnswer('YES');
    } else {
      actions.onAnswer('MISSING');
      if (gaps.length === 0 && waiting.length === 0) {
        setOpen(emptyGap());
      }
    }
  };
  return (
    <Box data-testid="step-needs" sx={{ display: 'grid', gap: 0.5, pl: { xs: 0, sm: 1.5 } }}>
      <FormControl>
        <FormLabel id={`${id}-needs`} sx={{ typography: 'body2' }}>{tr('Does this step have everything it needs?')}</FormLabel>
        <RadioGroup row aria-labelledby={`${id}-needs`} value={answer} onChange={(event) => choose(event.target.value)}>
          <FormControlLabel value="YES" control={<Radio size="small" id={fieldId(id, 'resources')} />} label={tr('Yes')} />
          <FormControlLabel value="MISSING" control={<Radio size="small" />} label={tr('Something is missing')} />
        </RadioGroup>
      </FormControl>
      {gaps.map((gap) => (
        <GapRow key={gap.key} gap={gap} onEdit={() => setOpen(gap)} onRemove={() => actions.onRemoveGap(gap.key)} />
      ))}
      {waiting.map((gap) => (
        <GapRow key={gap.key} gap={gap} suggested onEdit={() => setOpen(gap)} onRemove={() => actions.onRemoveGap(gap.key)}
          onApprove={() => (gap.kind ? actions.onApproveGap(gap.key) : setOpen(gap))} />
      ))}
      {answer === 'MISSING' && room && (
        <Box>
          <MuiButton size="small" onClick={() => setOpen(emptyGap())}>
            {gaps.length > 0 ? tr('Add another gap') : tr('Say what is missing')}
          </MuiButton>
        </Box>
      )}
      {open && (
        <GapSheet key={open.key} stepTitle={title} gap={open} choices={choices} token={token} onSuggest={actions.onSuggest}
          onSave={actions.onSaveGap} onClose={() => setOpen(null)} />
      )}
      {confirmYes && (
        <ConfirmDialog title={tr('Remove the gaps on this step?')}
          message={tr('Yes means nothing is missing, so the gaps you wrote for this step are removed from your draft.')}
          confirmLabel={tr('Remove the gaps')} danger
          onConfirm={() => {
            setConfirmYes(false);
            actions.onAnswer('YES');
          }}
          onClose={() => setConfirmYes(false)} />
      )}
    </Box>
  );
}

function GapRow({ gap, suggested = false, onEdit, onRemove, onApprove }: Readonly<{
  gap: DraftGap;
  suggested?: boolean;
  onEdit: () => void;
  onRemove: () => void;
  onApprove?: () => void;
}>) {
  // Show me, and a row of the summary, open the gap.
  useOpenOnFocus(gap.key, onEdit);
  const name = gap.note.trim() || tr('this gap');
  return (
    <Box data-testid="step-gap" sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
      <Box sx={{ flex: '1 1 200px', minWidth: 0, overflowWrap: 'anywhere' }}>
        <Typography variant="body2" sx={{ fontWeight: 600 }}>{gapLine(gap)}</Typography>
        <Typography variant="body2" color="text.secondary">{gap.note}</Typography>
        {(suggested || gap.fromFears) && (
          <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mt: 0.5 }}>
            {suggested && <Chip size="small" label={tr('AI suggestion')} />}
            {gap.fromFears && <Chip size="small" variant="outlined" label={tr('From your fear journal')} />}
          </Box>
        )}
      </Box>
      <Box sx={{ display: 'flex', ml: -1 }}>
        {onApprove && <MuiButton size="small" aria-label={tr('Approve {title}', { title: name })} onClick={onApprove}>{tr('Approve')}</MuiButton>}
        <MuiButton size="small" aria-label={tr('Edit {title}', { title: name })} onClick={onEdit}>{tr('Edit')}</MuiButton>
        <MuiButton size="small" aria-label={tr('Remove {title}', { title: name })} onClick={onRemove}>{tr('Remove')}</MuiButton>
      </Box>
    </Box>
  );
}
