import { useEffect, useRef, useState, type FormEvent } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import Typography from '@mui/material/Typography';
import { tr } from '../../i18n/translate';
import type { ModuleContent } from '../../types/vision';
import { looksLikeOtherLanguage } from '../../utils/khmerText';
import { ModuleContentAiCard } from '../ai/ModuleContentAiCard';
import { WhenAiOn } from '../ai/WhenAiOn';
import { Button } from '../common/Button';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { Input } from '../common/Input';
import { SaveKind } from '../common/SaveKind';
import { Textarea } from '../common/Textarea';
import { allTexts, isChanged, saveLabel, type ModuleFormState, type ModuleText } from './moduleText';

type Props = {
  token: string;
  module: ModuleContent;
  form: ModuleFormState;
  busy: boolean;
  saved: boolean;
  error: string;
  /** Someone else saved this text first: the way to the newest one (NFR-119-02). */
  onLoadNewest?: () => void;
  onType: (change: Partial<ModuleText>) => void;
  onSave: () => void;
  onBringBack?: () => void;
};

/** V119 (FR-119-06 to FR-119-11): the text of one module in one language. */
export function ModuleTextForm({ token, module, form, busy, saved, error, onLoadNewest, onType, onSave, onBringBack }: Readonly<Props>) {
  const [doubt, setDoubt] = useState(false);
  const { typed, language } = form;
  const savedBox = useRef<HTMLDivElement>(null);
  // The button is off after a save, so the focus goes to the message beside it (NFR-119-04).
  useEffect(() => {
    if (saved) savedBox.current?.focus({ preventScroll: true });
  }, [saved]);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (looksLikeOtherLanguage(language, allTexts(typed).join(' '))) setDoubt(true);
    else onSave();
  }

  return (
    <Card component="section" aria-label={tr('Edit text')}>
      <CardHeader title={<span id="module-form-heading" tabIndex={-1}>{module.position}. {module.title}</span>}
        subheader={module.translated ? undefined : tr('Showing English because this language has no text for this module yet.')} />
      <CardContent>
        <WhenAiOn token={token}>
          <Box sx={{ mb: 1.5 }}>
            <ModuleContentAiCard
              key={`${language}:${module.number}`}
              token={token}
              module={module}
              language={language}
              onFill={({ labels, ...fields }) => onType({
                ...Object.fromEntries(Object.entries(fields).filter(([, value]) => value)),
                ...(labels ? { labels: { ...typed.labels, ...labels } } : {}),
              })}
            />
          </Box>
        </WhenAiOn>
        <Box component="form" onSubmit={submit} sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 1.5, '& .MuiButton-root': { minHeight: 44 } }}>
          <SaveKind />
          <label>{tr('Title')}<Input aria-label={tr('Title')} value={typed.title} onChange={(event) => onType({ title: event.target.value })} required /></label>
          <label>{tr('Summary')}<Textarea value={typed.summary} onChange={(event) => onType({ summary: event.target.value })} required /></label>
          <label>{tr('Guidance')}<Textarea value={typed.guidance} onChange={(event) => onType({ guidance: event.target.value })} required /></label>
          <label>{tr('Exercise instructions')}<Textarea value={typed.exerciseInstructions} onChange={(event) => onType({ exerciseInstructions: event.target.value })} required /></label>
          {module.fields.length > 0 && <Typography variant="body2" sx={{ fontWeight: 600 }}>{tr('Form field labels')}</Typography>}
          {module.fields.map((field) => (
            <Input
              key={field.key}
              aria-label={tr('Label for {field}', { field: field.key })}
              value={typed.labels[field.key] ?? ''}
              onChange={(event) => onType({ labels: { ...typed.labels, [field.key]: event.target.value } })}
              required
            />
          ))}
          {saved && <Alert ref={savedBox} tabIndex={-1} severity="success" role="status" sx={{ '&:focus': { outline: 'none' } }}>{tr('Saved.')}</Alert>}
          {error && (
            <Alert severity="error" action={onLoadNewest && <Button variant="text" onClick={onLoadNewest}>{tr('Load the newest text')}</Button>}>{error}</Alert>
          )}
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            <Button type="submit" disabled={busy || !isChanged(form)}>
              {busy ? tr('Saving…') : saveLabel(language, module.position)}
            </Button>
            {onBringBack && (
              <Button type="button" variant="secondary" disabled={busy} onClick={onBringBack}>{tr('Bring back the text from before')}</Button>
            )}
          </Box>
        </Box>
      </CardContent>
      {doubt && (
        <ConfirmDialog
          title={language === 'km' ? tr('This text for Khmer has no Khmer letters.') : tr('This text for English is mostly Khmer.')}
          message={tr('Is this the right language?')}
          confirmLabel={tr('Save anyway')}
          cancelLabel={tr('Back to the text')}
          onConfirm={() => {
            setDoubt(false);
            onSave();
          }}
          onClose={() => setDoubt(false)}
        />
      )}
    </Card>
  );
}
