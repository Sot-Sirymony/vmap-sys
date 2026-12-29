import { useEffect, useState, type FormEvent } from 'react';
import Alert from '@mui/material/Alert';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { createVerse } from '../../api/growthApi';
import { KHMER_TEXT } from '../../design/khmerText';
import { useI18n } from '../../i18n/I18nContext';
import type { DailyLog } from '../../types/growth';
import type { VisionArea } from '../../types/vision';
import { Button } from '../common/Button';
import { LifeAreaSelect } from '../growth/LifeAreaSelect';
import type { ProverbsLanguage } from './proverbsLanguage';
import { KhmerNotice } from './ProverbsLanguageSwitch';
import type { PickedVerse } from './ReadStep';

/** 2. Capture: one verse a day, in the person's own words. */
export function CaptureStep({ log, primary, language, areas, token, picked, onPick, onAreasAdded, onSaved }: Readonly<{
  log: DailyLog;
  /** This step has the page's blue button. */
  primary: boolean;
  /** V137 (FR-137-04). */
  language: ProverbsLanguage;
  areas: VisionArea[]; token: string | null; picked: PickedVerse | null;
  onPick: (verse: PickedVerse | null) => void; onAreasAdded: (added: VisionArea[]) => void; onSaved: () => void;
}>) {
  const { t } = useI18n();
  const [reference, setReference] = useState(`Proverbs ${log.chapter}:`);
  // GW-FR-02: a tapped verse fills the reference; typing by hand drops the link (a text-only reference, as before).
  useEffect(() => {
    if (picked) setReference(`Proverbs ${picked.chapter}:${picked.verse}`);
  }, [picked]);
  const [ownWords, setOwnWords] = useState('');
  const [areaId, setAreaId] = useState('');
  const [why, setWhy] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!token) return;
    setSaving(true);
    setError('');
    try {
      await createVerse(token, { reference: reference.trim(), ownWords: ownWords.trim(), visionAreaId: areaId ? Number(areaId) : null,
        whyMatters: why.trim() || null, ofTheDay: true, verseDate: log.date,
        ...(picked ? { chapter: picked.chapter, verseNumber: picked.verse } : {}) });
      onPick(null);
      onSaved();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : t('Unable to save.'));
    } finally {
      setSaving(false);
    }
  }

  if (log.verseOfDay) {
    return (
      <Stack spacing={0.5}>
        <Typography variant="subtitle2">{log.verseOfDay.reference}</Typography>
        {log.verseOfDay.verseText && (
          <VerseText english={log.verseOfDay.verseText} khmer={log.khmer?.verseOfDay?.textKm} language={language} notice={log.khmer?.notice} />
        )}
        <Typography variant="body2">{log.verseOfDay.ownWords}</Typography>
        {log.verseOfDay.visionAreaName && <Chip size="small" label={log.verseOfDay.visionAreaName} sx={{ alignSelf: 'flex-start' }} />}
        {log.verseOfDay.whyMatters && <Typography variant="caption">{log.verseOfDay.whyMatters}</Typography>}
      </Stack>
    );
  }

  return (
    <Stack component="form" spacing={2} onSubmit={handleSubmit} aria-label={t('Verse of the day')}>
      <TextField size="small" label={t('Reference')} value={reference} required
        onChange={(event) => {
          setReference(event.target.value);
          if (picked) onPick(null);
        }} />
      {picked && (
        <VerseText english={picked.text} khmer={picked.textKm} language={language} notice={log.khmer?.notice} testId="picked-verse-text" />
      )}
      <TextField size="small" label={t('In my own words')} value={ownWords} multiline minRows={2}
        onChange={(event) => setOwnWords(event.target.value)} required />
      <LifeAreaSelect token={token} areas={areas} value={areaId} onChange={setAreaId} onAreasAdded={onAreasAdded} />
      <TextField size="small" label={t('Why it matters to me')} value={why} onChange={(event) => setWhy(event.target.value)} />
      {error && <Alert severity="error">{error}</Alert>}
      <Button type="submit" variant={primary ? 'primary' : 'secondary'} disabled={saving || !ownWords.trim() || !reference.trim()}>{t('Save verse')}</Button>
    </Stack>
  );
}

/** V137 (FR-137-04, FR-137-09): the words of a verse, in Khmer when chosen and there is Khmer for it. */
function VerseText({ english, khmer, language, notice, testId }: Readonly<{
  english: string; khmer?: string; language: ProverbsLanguage; notice?: string; testId?: string;
}>) {
  const inKhmer = language === 'km' && Boolean(khmer);
  return (
    <>
      <Typography variant="body2" color="text.secondary" lang={inKhmer ? 'km' : 'en'} data-testid={testId}
        sx={inKhmer ? KHMER_TEXT : { fontStyle: 'italic' }}>
        {inKhmer ? khmer : english}
      </Typography>
      {inKhmer && notice && <KhmerNotice notice={notice} />}
    </>
  );
}
