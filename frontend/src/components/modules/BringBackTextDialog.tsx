import { useState } from 'react';
import Box from '@mui/material/Box';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Typography from '@mui/material/Typography';
import { formatDate } from '../../i18n/formatDate';
import { tr } from '../../i18n/translate';
import type { ModuleContent, ModuleContentBefore } from '../../types/vision';
import { toFailure, type FormFailure } from '../../utils/formErrors';
import { Button } from '../common/Button';
import { FormError } from '../common/FormError';
import { textOf, type ModuleText } from './moduleText';

type Props = {
  module: ModuleContent;
  before: ModuleContentBefore;
  language: string;
  onRestore: () => Promise<void>;
  onClose: () => void;
};

/** V119 (FR-119-10, D-119-2): both texts beside each other, then the swap. The text of now becomes the one from before. */
export function BringBackTextDialog({ module, before, language, onRestore, onClose }: Readonly<Props>) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<FormFailure | null>(null);

  async function restore() {
    setBusy(true);
    setError(null);
    try {
      await onRestore();
    } catch (caught) {
      setError(toFailure(caught, tr('Unable to bring back this text.')));
      setBusy(false);
    }
  }

  return (
    <Dialog open onClose={busy ? undefined : onClose} maxWidth="md" fullWidth aria-labelledby="bring-back-title">
      <DialogTitle id="bring-back-title">{tr('Bring back the text from before')}</DialogTitle>
      <DialogContent>
        {before.replacedAt && (
          <Typography variant="body2" sx={{ mb: 2 }}>
            {before.replacedBy
              ? tr('It was replaced on {date} by {name}.', { date: formatDate(new Date(before.replacedAt)), name: before.replacedBy })
              : tr('It was replaced on {date}.', { date: formatDate(new Date(before.replacedAt)) })}
          </Typography>
        )}
        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' } }}>
          <TextColumn heading={tr('The text from before')} text={textOf(before)} language={language} />
          <TextColumn heading={tr('The text of now')} text={textOf(module)} language={language} />
        </Box>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
          {tr('The two texts change places, so you can go back again.')}
        </Typography>
        <FormError failure={error} />
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2, flexWrap: 'wrap', gap: 1, '& .MuiButton-root': { minHeight: 44, ml: 0 } }}>
        <Button onClick={() => void restore()} disabled={busy}>{busy ? tr('Saving…') : tr('Bring back this text')}</Button>
        <Button variant="secondary" onClick={onClose} disabled={busy}>{tr('Cancel')}</Button>
      </DialogActions>
    </Dialog>
  );
}

function TextColumn({ heading, text, language }: Readonly<{ heading: string; text: ModuleText; language: string }>) {
  const parts: [string, string][] = [
    [tr('Title'), text.title], [tr('Summary'), text.summary], [tr('Guidance'), text.guidance], [tr('Exercise instructions'), text.exerciseInstructions],
    ...Object.entries(text.labels).map(([key, label]): [string, string] => [tr('Label for {field}', { field: key }), label]),
  ];
  return (
    <Box component="section" aria-label={heading}>
      <Typography variant="subtitle1" component="h3" sx={{ fontWeight: 700 }}>{heading}</Typography>
      {parts.map(([label, value]) => (
        <Box key={label} sx={{ mt: 1 }}>
          <Typography variant="caption" color="text.secondary">{label}</Typography>
          <Typography variant="body2" lang={language} sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{value}</Typography>
        </Box>
      ))}
    </Box>
  );
}
