import { useEffect, useState, type FormEvent } from 'react';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { Link as RouterLink, useNavigate } from 'react-router';
import Link from '@mui/material/Link';
import { createVerse, getDailyLog, saveDailyLog } from '../../api/growthApi';
import { listVisionAreas } from '../../api/visionAreaApi';
import { useI18n } from '../../i18n/I18nContext';
import type { DailyLog } from '../../types/growth';
import type { VisionArea } from '../../types/vision';
import { Button } from '../common/Button';
import { SaveState, type SaveStatus } from '../common/SaveState';
import { useHideWisdom } from '../../hooks/useHideWisdom';
import { LifeAreaSelect } from './LifeAreaSelect';

/**
 * V66 (GS-FR-08 to GS-FR-14): Today's way into the Daily Log, with how much of
 * today is done and the streak. Shows nothing when the log cannot be read.
 *
 * V71 (FR-71-01 to FR-71-03): steps 1 and 2 can be done here. Mark as read and
 * Capture a verse save to the same Daily Log and verse records as the Daily
 * Log page (BR-71-02); steps 3 to 5 stay on that page. The card is a Customise
 * Today block (`visible`) and is always hidden with the wisdom features.
 */
export function DailyLogTodayCard({ token, visible = true, onShown }: Readonly<{
  token: string; visible?: boolean;
  /** V86 (FR-86-12): says whether the card shows, so Today can count it among the folded reminders. */
  onShown?: (shown: boolean) => void;
}>) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [log, setLog] = useState<DailyLog | null>(null);
  const { hidden: hideWisdom } = useHideWisdom(token);
  const [readStatus, setReadStatus] = useState<SaveStatus>('idle');
  const [capturing, setCapturing] = useState(false);

  useEffect(() => {
    let live = true;
    getDailyLog(token, undefined, { khmer: false }).then((next) => live && setLog(next)).catch(() => live && setLog(null));
    return () => {
      live = false;
    };
  }, [token]);

  const shown = Boolean(log) && !hideWisdom && visible;
  useEffect(() => {
    onShown?.(shown);
  }, [shown, onShown]);

  // V67 (GW-FR-15): hidden with the wisdom tools; Today's top 3 and Next dream step stay.
  if (!log || !shown) return null;
  const done = [log.read, log.captured, log.planned, log.reflected].filter(Boolean).length;

  const markRead = () => {
    setReadStatus('saving');
    saveDailyLog(token, log.date, { readDone: true })
      .then((next) => {
        setLog(next);
        setReadStatus('saved');
      })
      .catch(() => setReadStatus('error'));
  };

  return (
    <Card component="section" aria-label={t('Daily Log')} data-testid="daily-log-today">
      <CardContent>
        <Stack spacing={1.5}>
          {/* BRD 131 (FR-131-19): read, capture, plan, reflect. The sentence below says the same in words. */}
          <div className="today-segments" aria-hidden="true">
            {[log.read, log.captured, log.planned, log.reflected].map((kept, index) => (
              <span key={index} data-done={kept || undefined} />
            ))}
          </div>
          <Stack direction="row" spacing={2} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
            <Typography variant="body2" sx={{ flex: '1 1 14rem', fontWeight: 600 }} aria-live="polite">
              {log.complete
                ? t('Daily Log: today is complete. Streak: {count} day(s).', { count: log.streak })
                : t('Daily Log: {done} of 4 required steps done (read, capture, plan, reflect). Streak: {count} day(s).', { done, count: log.streak })}
            </Typography>
            {/* DESIGN.md: one primary per screen; on Today that is Plan my day. */}
            <Button variant="secondary" onClick={() => navigate('/daily-log')}>{t('Open the Daily Log')}</Button>
          </Stack>

          {/* FR-71-01: step 1, Read. */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
            <Typography variant="body2" sx={{ flex: '1 1 12rem' }}>
              {t('1. Read: Proverbs {chapter}', { chapter: log.chapter })}{' · '}
              <Link component={RouterLink} to="/daily-log">{t('Read the chapter')}</Link>
            </Typography>
            {log.read ? (
              <Typography variant="body2" color="text.secondary">{t('Read')}</Typography>
            ) : (
              <Button variant="text" disabled={readStatus === 'saving'} onClick={markRead}>{t('Mark as read')}</Button>
            )}
            <SaveState status={readStatus} onRetry={markRead} />
          </Box>

          {/* FR-71-01: step 2, Capture. */}
          <Box>
            {log.verseOfDay ? (
              <Typography variant="body2">
                {t('2. Capture')}: {log.verseOfDay.reference}: {log.verseOfDay.ownWords}
              </Typography>
            ) : (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                <Typography variant="body2" sx={{ flex: '1 1 12rem' }}>{t('2. Capture: your verse of the day')}</Typography>
                {!capturing && <Button variant="text" onClick={() => setCapturing(true)}>{t('Capture a verse')}</Button>}
              </Box>
            )}
            {capturing && !log.verseOfDay && (
              <CaptureForm token={token} log={log} onCancel={() => setCapturing(false)}
                onSaved={(next) => {
                  setLog(next);
                  setCapturing(false);
                }} />
            )}
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );
}

/** FR-71-01: the Daily Log page's capture fields, in the same order. */
function CaptureForm({ token, log, onCancel, onSaved }: Readonly<{
  token: string; log: DailyLog; onCancel: () => void; onSaved: (log: DailyLog) => void;
}>) {
  const { t } = useI18n();
  const [areas, setAreas] = useState<VisionArea[]>([]);
  const [reference, setReference] = useState(`Proverbs ${log.chapter}:`);
  const [ownWords, setOwnWords] = useState('');
  const [areaId, setAreaId] = useState('');
  const [why, setWhy] = useState('');
  const [status, setStatus] = useState<SaveStatus>('idle');
  const [message, setMessage] = useState('');

  useEffect(() => {
    listVisionAreas(token).then(setAreas).catch(() => setAreas([]));
  }, [token]);

  async function save(event?: FormEvent) {
    event?.preventDefault();
    setStatus('saving');
    setMessage('');
    try {
      await createVerse(token, { reference: reference.trim(), ownWords: ownWords.trim(), visionAreaId: areaId ? Number(areaId) : null,
        whyMatters: why.trim() || null, ofTheDay: true, verseDate: log.date });
      setStatus('saved');
      onSaved(await getDailyLog(token, log.date, { khmer: false }));
    } catch (error) {
      setStatus('error');
      setMessage(error instanceof Error ? t(error.message) : '');
    }
  }

  return (
    <Stack component="form" spacing={1.5} sx={{ mt: 1 }} onSubmit={(event) => void save(event)} aria-label={t('Verse of the day')}>
      <TextField size="small" label={t('Reference')} value={reference} required onChange={(event) => setReference(event.target.value)} />
      <TextField size="small" label={t('In my own words')} value={ownWords} multiline minRows={2} required
        onChange={(event) => setOwnWords(event.target.value)} />
      <LifeAreaSelect token={token} areas={areas} value={areaId} onChange={setAreaId}
        onAreasAdded={(added) => setAreas((current) => [...current, ...added])} />
      <TextField size="small" label={t('Why it matters to me')} value={why} onChange={(event) => setWhy(event.target.value)} />
      <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
        <Button type="submit" variant="secondary" disabled={status === 'saving' || !ownWords.trim() || !reference.trim()}>{t('Save verse')}</Button>
        <Button variant="text" onClick={onCancel}>{t('Cancel')}</Button>
        <SaveState status={status} message={message} onRetry={() => void save()} />
      </Box>
    </Stack>
  );
}
