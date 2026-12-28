import { useCallback, useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useLocation, useNavigate } from 'react-router';
import { getReminderLink, pressReminderLink, undoReminderLink, type ReminderChoice, type ReminderLink, type ReminderLinkState } from '../api/reminderLinkApi';
import { Button } from '../components/common/Button';
import { Loading } from '../components/common/Loading';
import { usePrivatePage } from '../hooks/usePrivatePage';
import { formatDate } from '../i18n/formatDate';
import { loadKhmerTexts } from '../i18n/khmerTexts';
import { currentLanguage, translate, type Language } from '../i18n/translate';
import { AuthLayout } from '../layouts/AuthLayout';
import { failureText } from '../utils/formErrors';

/** FR-87-13: how long Undo is offered; the server keeps the same limit. */
const UNDO_MS = 10 * 60_000;

type Say = (text: string, values?: Record<string, string>) => string;

const KIND_NAMES = { MORNING: 'Morning message', EVENING: 'Evening message', REPORT: 'Report reminder' } as const;

function question(link: ReminderLink, t: Say): string {
  if (link.action === 'TURN_OFF') return t('Fewer or no reminders?');
  return link.action === 'MOVE' ? t('Move this to tomorrow?') : t('Mark this as done?');
}

function confirmLabel(link: ReminderLink, t: Say): string {
  return link.action === 'MOVE' ? t('Move to tomorrow') : t('Mark as done');
}

function result(link: ReminderLink, t: Say, nextMonday: boolean): string {
  const title = link.title ?? '';
  if (link.action === 'TURN_OFF') {
    if (link.choice === 'KIND' && link.kind) return t('Off: {kind}. Your other reminders still come.', { kind: t(KIND_NAMES[link.kind]) });
    if (link.choice === 'PAUSE' && link.pausedUntil) {
      return t('Your reminders are paused until {date}. Then they start again by themselves.',
        { date: formatDate(new Date(`${link.pausedUntil}T00:00:00`), { language: link.language }) });
    }
    return t('Your reminders are off. You can turn them on again in your account.');
  }
  if (link.action !== 'MOVE') return t('Done: {title}', { title });
  return nextMonday ? t('Moved to next Monday: {title}', { title }) : t('Moved to tomorrow: {title}', { title });
}

/** FR-87-15: why there is nothing to press, in words. */
function ended(state: ReminderLinkState, t: Say): string {
  switch (state) {
    case 'EXPIRED': return t('This link has ended. Links in a reminder work for 48 hours.');
    case 'USED': return t('This link was already used.');
    case 'ITEM_DONE': return t('This is already done.');
    case 'ITEM_MOVED': return t('The date of this item changed after the reminder, so nothing was changed.');
    case 'ITEM_GONE': return t('This item is archived, so nothing was changed.');
    case 'REMINDERS_OFF': return t('Your reminders are off.');
    case 'TOO_LATE_TO_UNDO': return t('This can no longer be undone here. Open the app to change it.');
    default: return t('This link does not work. Open the app instead.');
  }
}

/**
 * V87 (FR-87-12 to FR-87-15, NFR-87-03): the small page behind a reminder's
 * Done, Move to tomorrow and Turn off links, opened without signing in. It
 * names the item, waits for one press and says what happened. The token stands
 * after the # in the address, so no web server sees or logs it. The words are
 * in the person's own language, not this browser's.
 */
export function ReminderLinkPage() {
  const token = useLocation().hash.slice(1);
  const navigate = useNavigate();
  const [link, setLink] = useState<ReminderLink | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [undoOpen, setUndoOpen] = useState(true);
  const [movedToMonday, setMovedToMonday] = useState(false);
  usePrivatePage();

  const language: Language = link?.language ?? currentLanguage();
  const t: Say = useCallback((text, values) => translate(language, text, values), [language]);

  const load = useCallback(() => {
    setError('');
    getReminderLink(token)
      .then(async (next) => {
        // FR-87-01: the person's language may not be this browser's, whose Khmer texts are not loaded (V100).
        if (next.language === 'km') await loadKhmerTexts().catch(() => undefined);
        setLink(next);
      })
      .catch((failure: unknown) => setError(failureText(failure, 'Unable to open this link.')));
  }, [token]);
  useEffect(load, [load]);

  const state = link?.state;
  useEffect(() => {
    if (state !== 'DONE') return undefined;
    setUndoOpen(true);
    const timer = window.setTimeout(() => setUndoOpen(false), UNDO_MS);
    return () => window.clearTimeout(timer);
  }, [state]);

  async function run(action: (token: string) => Promise<ReminderLink>) {
    setBusy(true);
    setError('');
    try {
      setLink(await action(token));
    } catch (failure) {
      setError(failureText(failure, 'Unable to save this.'));
    } finally {
      setBusy(false);
    }
  }

  const choose = (choice: ReminderChoice) => void run((pressed) => pressReminderLink(pressed, choice));
  const press = (nextMonday: boolean) => {
    setMovedToMonday(nextMonday);
    void run((pressed) => (nextMonday ? pressReminderLink(pressed, undefined, true) : pressReminderLink(pressed)));
  };

  const openToday = <Button onClick={() => navigate('/today')}>{t('Open today')}</Button>;

  let body: React.ReactNode;
  if (!link) {
    body = error ? <Button onClick={load}>{t('Try again')}</Button> : <Loading />;
  } else if (link.state === 'READY') {
    body = (
      <>
        <Typography variant="h3" component="h2">{question(link, t)}</Typography>
        {link.title && <Typography sx={{ overflowWrap: 'anywhere' }}>{link.title}</Typography>}
        {link.action === 'TURN_OFF' ? (
          <>
            {/* V118 (FR-118-27): each choice is one press, and each has Undo. */}
            {link.kind && (
              <Button disabled={busy} onClick={() => choose('KIND')}>{t('Turn off only this kind: {kind}', { kind: t(KIND_NAMES[link.kind]) })}</Button>
            )}
            <Button variant={link.kind ? 'secondary' : 'primary'} disabled={busy} onClick={() => choose('PAUSE')}>{t('Pause for a week')}</Button>
            <Button variant="secondary" disabled={busy} onClick={() => choose('ALL')}>{t('Turn off all')}</Button>
          </>
        ) : <Button disabled={busy} onClick={() => press(false)}>{confirmLabel(link, t)}</Button>}
        {link.action === 'MOVE' && <Button variant="secondary" disabled={busy} onClick={() => press(true)}>{t('Next Monday')}</Button>}
      </>
    );
  } else if (link.state === 'DONE') {
    body = (
      <>
        <Typography role="status" sx={{ overflowWrap: 'anywhere' }}>{result(link, t, movedToMonday)}</Typography>
        {link.pastStepDate && <Typography>{t("This is now after its step's date.")}</Typography>}
        {openToday}
        {undoOpen && <Button variant="secondary" disabled={busy} onClick={() => void run(undoReminderLink)}>{t('Undo')}</Button>}
      </>
    );
  } else if (link.state === 'REFUSED') {
    body = (
      <>
        <Typography role="status" sx={{ overflowWrap: 'anywhere' }}>{t('{title} was not changed.', { title: link.title ?? '' })}</Typography>
        {link.reason && <Typography>{t(link.reason)}</Typography>}
        <Button onClick={() => navigate(link.openPath ?? '/today')}>{t('Open')}</Button>
      </>
    );
  } else {
    body = (
      <>
        <Typography role="status" sx={{ overflowWrap: 'anywhere' }}>
          {link.state === 'UNDONE' ? t('Undone. Everything is as it was before.') : ended(link.state, t)}
        </Typography>
        {openToday}
      </>
    );
  }

  return (
    <AuthLayout>
      <Stack spacing={2} lang={language} sx={{ mt: 2, '& .MuiButton-root': { minHeight: 44 } }}>
        {error && <Alert severity="error">{t(error)}</Alert>}
        {body}
      </Stack>
    </AuthLayout>
  );
}
