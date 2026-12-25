import { useMemo, useState } from 'react';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { useSessionDraft } from '../../hooks/useSessionDraft';
import { useI18n } from '../../i18n/I18nContext';
import type { Applied, DailyEntryRequest, DailyLog } from '../../types/growth';
import { Button } from '../common/Button';
import { DraftRestoreBar } from '../common/DraftRestoreBar';

const MAX_WHAT_HAPPENED = 2000;

/** 5. Reflect: did I live it out, what happened, and the lesson. */
export function ReflectStep({ log, primary, onSave }: Readonly<{
  log: DailyLog;
  /** This step has the page's blue button. */
  primary: boolean;
  onSave: (request: DailyEntryRequest) => void;
}>) {
  const { t } = useI18n();
  const [applied, setApplied] = useState<Applied | null>(log.entry?.applied ?? null);
  const [lesson, setLesson] = useState(log.entry?.lesson ?? '');
  const [whatHappened, setWhatHappened] = useState(log.entry?.whatHappened ?? '');
  const tooLong = whatHappened.length > MAX_WHAT_HAPPENED;
  // V71 (FR-71-18): the reflection survives a reload in this tab, until it is saved.
  const reflection = useMemo(() => ({ applied, lesson, whatHappened }), [applied, lesson, whatHappened]);
  const draft = useSessionDraft(`reflection:${log.date}`, reflection,
    (value) => !value.lesson.trim() && !value.whatHappened.trim());
  return (
    <Stack spacing={2}>
      {draft.offer && (
        <DraftRestoreBar
          onRestore={() => {
            const found = draft.restore();
            if (!found) return;
            setApplied(found.applied);
            setLesson(found.lesson);
            setWhatHappened(found.whatHappened);
          }}
          onDiscard={draft.discard} />
      )}
      {log.verseOfDay && <Typography variant="body2">{t('Verse')}: {log.verseOfDay.reference}: {log.verseOfDay.ownWords}</Typography>}
      {log.entry?.actionText && <Typography variant="body2">{t('Action')}: {log.entry.actionText}</Typography>}
      <Typography variant="subtitle2" id="applied-label">{t('Did I live it out today?')}</Typography>
      <ToggleButtonGroup exclusive size="small" aria-labelledby="applied-label" value={applied}
        onChange={(_, next: Applied | null) => next && setApplied(next)}>
        <ToggleButton value="YES">{t('Yes')}</ToggleButton>
        <ToggleButton value="PARTLY">{t('Partly')}</ToggleButton>
        <ToggleButton value="NO">{t('No')}</ToggleButton>
      </ToggleButtonGroup>
      {/* V67 (GW-FR-09): optional; it does not change when a day counts as complete. */}
      <TextField size="small" label={t('What happened? (optional)')} value={whatHappened} multiline minRows={2}
        onChange={(event) => setWhatHappened(event.target.value)} error={tooLong}
        helperText={tooLong ? t('Keep it to 2,000 characters.') : `${whatHappened.length} / 2,000`} />
      <TextField size="small" label={t('Lesson')} value={lesson} multiline minRows={2} onChange={(event) => setLesson(event.target.value)} />
      <Button variant={primary ? 'primary' : 'secondary'} disabled={!applied || tooLong}
        onClick={() => {
          if (!applied) return;
          draft.clear();
          onSave({ applied, lesson: lesson.trim(), whatHappened: whatHappened.trim() });
        }}>{t('Save reflection')}</Button>
    </Stack>
  );
}
