import { useEffect, useRef, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { translateToKhmer } from '../../api/aiAdminApi';
import { resetUiTextOverride, saveUiTextOverride } from '../../api/uiTextApi';
import { tr, type Language } from '../../i18n/translate';
import type { UiTextOverride } from '../../types/vision';
import { WhenAiOn } from '../ai/WhenAiOn';
import { Button } from '../common/Button';
import { SaveKind } from '../common/SaveKind';
import { defaultText, placeholderFaults, placeholdersOf, type InterfaceTextLine } from './interfaceTexts';
import { failureText } from '../../utils/formErrors';

type Props = {
  token: string;
  language: Language;
  line: InterfaceTextLine;
  onChanged: (changed: boolean) => void;
  onSaved: (saved: UiTextOverride) => void;
  onReset: (removed: UiTextOverride) => void;
};

/** V119 (FR-119-25, FR-119-29): the opened text with its box. The placeholders stand above it as fixed parts. */
export function InterfaceTextEditor({ token, language, line, onChanged, onSaved, onReset }: Readonly<Props>) {
  const { source, shown, change } = line;
  const [draft, setDraft] = useState(shown);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLTextAreaElement>(null);
  const changed = draft.trim() !== shown;
  const placeholders = placeholdersOf(source);
  const { missing, unknown } = placeholderFaults(source, draft);
  const wrong = missing.length + unknown.length > 0;

  useEffect(() => onChanged(changed), [changed, onChanged]);
  useEffect(() => box.current?.focus(), []);

  /** `done` runs only when the server agreed; a refusal keeps what was typed (FR-119-18). */
  async function run<T>(action: () => Promise<T>, done: (answer: T) => void, failed: string) {
    setBusy(true);
    setError('');
    try {
      done(await action());
    } catch (caught) {
      setError(failureText(caught, failed));
    } finally {
      setBusy(false);
    }
  }

  // AI-FR-23: a draft in the box; the admin reviews it and saves.
  const suggest = () => run(() => translateToKhmer(token, [source]), ({ translations: [suggestion] }) => {
    if (suggestion) setDraft(suggestion);
    else setError(tr('No usable draft this time. Try again, or write it yourself.'));
  }, tr('AI help is temporarily unavailable.'));

  return (
    <Stack spacing={1} sx={{ px: 2, pb: 2, '& .MuiButton-root': { minHeight: 44 } }}>
      <SaveKind />
      {change && (
        <Typography variant="caption" color="text.secondary" lang={language}>
          {tr('Default: {text}', { text: defaultText(language, source) })}
        </Typography>
      )}
      {placeholders.length > 0 && (
        <Box>
          <Typography variant="caption" color="text.secondary">{tr('Keep these parts in the text exactly as they are:')}</Typography>
          <Stack direction="row" spacing={0.5} useFlexGap sx={{ flexWrap: 'wrap' }}>
            {placeholders.map((part) => <Chip key={part} size="small" variant="outlined" label={part} translate="no" />)}
          </Stack>
        </Box>
      )}
      <TextField
        size="small"
        fullWidth
        multiline
        minRows={2}
        value={draft}
        error={wrong}
        onChange={(event) => setDraft(event.target.value)}
        inputRef={box}
        slotProps={{ htmlInput: { 'aria-label': tr('Text for "{source}"', { source }), lang: language, 'aria-describedby': 'placeholder-faults' } }}
      />
      <Typography id="placeholder-faults" role="status" variant="body2" color="error">
        {missing.length > 0 && tr('Missing: {list}.', { list: missing.join(', ') })}{' '}
        {unknown.length > 0 && tr('Not in the original: {list}.', { list: unknown.join(', ') })}
      </Typography>
      {error && <Alert severity="error">{error}</Alert>}
      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
        <Button disabled={busy || !changed || !draft.trim() || wrong}
          onClick={() => void run(() => saveUiTextOverride(token, language, source, draft.trim()), onSaved, tr('Unable to save this text.'))}>
          {tr('Save')}
        </Button>
        {language === 'km' && (
          <WhenAiOn token={token}>
            <Button variant="secondary" disabled={busy} onClick={() => void suggest()}>{tr('Suggest Khmer')}</Button>
          </WhenAiOn>
        )}
        {change && (
          <Button variant="secondary" disabled={busy}
            onClick={() => void run(() => resetUiTextOverride(token, change.id), () => onReset(change), tr('Unable to reset this text.'))}>
            {tr('Reset to default')}
          </Button>
        )}
      </Box>
    </Stack>
  );
}
