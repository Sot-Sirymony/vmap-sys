import { useEffect, useRef, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { assistVerseKhmer, keepVerseTranslation } from '../../api/growthApi';
import { useFormDraft } from '../../hooks/useFormDraft';
import { useI18n } from '../../i18n/I18nContext';
import type { Verse, VerseAssist, VerseAssistAction, VersePart } from '../../types/growth';
import { failureText } from '../../utils/formErrors';
import { khmerReference, VERSE_PARTS } from '../../utils/verseKhmer';
import { Button } from '../common/Button';
import { DraftRestoreBar } from '../common/DraftRestoreBar';

type Texts = Record<VersePart, string>;
type Draft = Texts & { source: string; edited: boolean };

const NOTICE_SEEN = 'vms.verseKhmerNotice';
const PART_LABELS: Record<VersePart, string> = { verseText: 'Verse text', ownWords: 'In my own words', whyMatters: 'Why it matters to me' };

function noticeSeen() {
  try {
    return localStorage.getItem(NOTICE_SEEN) === 'seen';
  } catch {
    return false;
  }
}

function rememberNotice() {
  try {
    localStorage.setItem(NOTICE_SEEN, 'seen');
  } catch {
    // Without storage the notice is shown again.
  }
}

const texts = (from: Partial<Record<VersePart, string | null>> | null | undefined): Texts => ({
  verseText: from?.verseText ?? '', ownWords: from?.ownWords ?? '', whyMatters: from?.whyMatters ?? '',
});

/**
 * V136 (FR-136-02 to FR-136-13): one saved verse beside its Khmer. The assistant drafts and explains; nothing is saved
 * until Keep, and a new wording never replaces kept or edited text by itself.
 */
export function VerseKhmerPanel({ verse, token, unavailable, onSaved, onClose }: Readonly<{
  verse: Verse;
  token: string;
  /** Why the assistant cannot be used now, or null when it can (NFR-136-06). */
  unavailable: string | null;
  onSaved: () => void;
  onClose: () => void;
}>) {
  const { t, language } = useI18n();
  const kept = verse.translation;
  const [draft, setDraft] = useState<Draft>({ ...texts(kept), source: kept?.source ?? '', edited: kept?.edited ?? false });
  const [proposal, setProposal] = useState<VerseAssist | null>(null);
  const [alreadyKhmer, setAlreadyKhmer] = useState<VersePart[]>([]);
  const [explanation, setExplanation] = useState('');
  const [crisis, setCrisis] = useState('');
  const [word, setWord] = useState('');
  const [busy, setBusy] = useState<'ai' | 'keep' | null>(null);
  const [failure, setFailure] = useState<{ message: string; retry?: () => void } | null>(null);
  const running = useRef<AbortController | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const unsaved = useFormDraft({ name: 'verse-khmer', id: verse.id, open: true, values: draft, onRestore: setDraft });
  const hasDraft = VERSE_PARTS.some((part) => draft[part].trim());

  async function ask(action: VerseAssistAction) {
    const controller = new AbortController();
    running.current = controller;
    setBusy('ai');
    setFailure(null);
    setExplanation('');
    setCrisis('');
    try {
      const answer = await assistVerseKhmer(token, verse.id, {
        action,
        ...(action === 'TRANSLATE' ? {} : { verseText: draft.verseText, ownWords: draft.ownWords, whyMatters: draft.whyMatters }),
        ...(action === 'EXPLAIN' ? { word: word.trim() } : {}),
      }, language, controller.signal);
      if (controller.signal.aborted) return;
      if (answer.crisisReply) setCrisis(answer.crisisReply);
      else if (action === 'EXPLAIN') setExplanation(answer.explanation ?? '');
      else {
        setAlreadyKhmer(answer.alreadyKhmer);
        // FR-136-09: kept or edited text stays until the person chooses the new wording.
        if (hasDraft && (kept || draft.edited)) setProposal(answer);
        else setDraft({ ...texts(answer), source: answer.source, edited: false });
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        setFailure({ message: failureText(error, t('The assistant could not translate this verse. Try again.')),
          retry: () => void ask(action) });
      }
    } finally {
      if (running.current === controller) {
        running.current = null;
        setBusy(null);
      }
    }
  }

  function stop() {
    running.current?.abort();
    running.current = null;
    setBusy(null);
  }

  // After the first time, pressing Translate to Khmer on the verse translates at once (AC-136-01).
  useEffect(() => {
    heading.current?.focus();
    const timer = window.setTimeout(() => {
      if (!kept && !unavailable && noticeSeen() && !unsaved.offered) void ask('TRANSLATE');
    }, 0);
    return () => {
      window.clearTimeout(timer);
      running.current?.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function translate() {
    rememberNotice();
    void ask('TRANSLATE');
  }

  async function keep() {
    setBusy('keep');
    setFailure(null);
    const done = unsaved.saving();
    try {
      await keepVerseTranslation(token, verse.id, { verseText: draft.verseText, ownWords: draft.ownWords,
        whyMatters: draft.whyMatters, edited: draft.edited, source: draft.source });
      done();
      onSaved();
      onClose();
    } catch (error) {
      setFailure({ message: failureText(error, t('Unable to keep the translation.')) });
      setBusy(null);
    }
  }

  function discard() {
    stop();
    unsaved.saving()();
    onClose();
  }

  const originals: Texts = texts(verse);
  const shown = VERSE_PARTS.filter((part) => originals[part].trim());

  return (
    <Box role="region" aria-label={t('{reference} in Khmer', { reference: verse.reference })} sx={{ mt: 2, pt: 2, borderTop: 1, borderColor: 'divider' }}>
      <Stack spacing={2}>
        <Typography variant="subtitle2" component="h3" ref={heading} tabIndex={-1} lang="km" sx={{ outline: 'none' }}>
          {khmerReference(verse.reference)}
        </Typography>
        {unsaved.offered && <DraftRestoreBar onRestore={unsaved.restore} onDiscard={unsaved.discard} />}
        {!hasDraft && !busy && (
          <Typography variant="body2" color="text.secondary">
            {t('Claude is sent the reference, the verse text, your own words and why it matters. Nothing else.')}
          </Typography>
        )}
        {hasDraft && <Alert severity="info">{t('AI translation · check it before you rely on it')}</Alert>}
        {shown.map((part) => (
          <Box key={part} sx={{ display: 'grid', gap: 1, gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' } }}>
            <Box>
              <Typography variant="caption" color="text.secondary">{t(PART_LABELS[part])}</Typography>
              <Typography variant="body2" lang={alreadyKhmer.includes(part) ? 'km' : 'en'}>{originals[part]}</Typography>
            </Box>
            {alreadyKhmer.includes(part)
              ? <Typography variant="body2" color="text.secondary">{t('Already in Khmer, not sent.')}</Typography>
              : hasDraft && (
                <Box>
                  <TextField fullWidth multiline label={`${t(PART_LABELS[part])} (ខ្មែរ)`} value={draft[part]}
                    onChange={(event) => setDraft({ ...draft, [part]: event.target.value, edited: true })}
                    slotProps={{ htmlInput: { maxLength: 4000, lang: 'km' } }} sx={{ '& textarea': { lineHeight: 1.7 } }} />
                  {part === 'verseText' && (
                    <Typography variant="caption" color="text.secondary">{t('Not a published Khmer Bible version')}</Typography>
                  )}
                </Box>
              )}
          </Box>
        ))}

        <Box aria-live="polite">
          {busy === 'ai' && (
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <Typography variant="body2">{t('Translating…')}</Typography>
              <Button variant="text" onClick={stop}>{t('Stop')}</Button>
            </Stack>
          )}
          {explanation && <Alert severity="info" lang={language}>{explanation}</Alert>}
          {crisis && <Alert severity="warning" sx={{ whiteSpace: 'pre-line' }}>{crisis}</Alert>}
        </Box>
        {failure && (
          <Alert severity="error" action={failure.retry ? <Button variant="text" onClick={failure.retry}>{t('Try again')}</Button> : undefined}>
            {failure.message}
          </Alert>
        )}
        {unavailable && <Typography variant="body2" color="text.secondary">{unavailable}</Typography>}

        {proposal && (
          <Alert severity="success">
            <Typography variant="subtitle2">{t('New wording')}</Typography>
            {VERSE_PARTS.map((part) => proposal[part] && (
              <Typography key={part} variant="body2" lang="km" sx={{ lineHeight: 1.7 }}>{proposal[part]}</Typography>
            ))}
            <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
              <Button onClick={() => {
                setDraft({ ...texts(proposal), source: proposal.source, edited: false });
                setProposal(null);
              }}>{t('Use this')}</Button>
              <Button variant="text" onClick={() => setProposal(null)}>{t('Keep mine')}</Button>
            </Stack>
          </Alert>
        )}

        {!hasDraft && (
          <Stack direction="row" spacing={1}>
            <Button onClick={translate} disabled={busy !== null || unavailable !== null}>{t('Translate')}</Button>
            <Button variant="secondary" onClick={discard}>{t('Close')}</Button>
          </Stack>
        )}
        {hasDraft && (
          <>
            <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', rowGap: 1 }}>
              {([['SIMPLER', 'Simpler words'], ['FORMAL', 'More formal'], ['ANOTHER', 'Another wording'],
                ...(kept ? [['TRANSLATE', 'Translate again']] : [])] as [VerseAssistAction, string][]).map(([action, label]) => (
                <Button key={action} variant="secondary" disabled={busy !== null || unavailable !== null}
                  onClick={() => void ask(action)}>{t(label)}</Button>
              ))}
            </Stack>
            <Stack component="form" direction="row" spacing={1} onSubmit={(event) => {
              event.preventDefault();
              void ask('EXPLAIN');
            }}>
              <TextField size="small" label={t('A word to explain')} value={word} onChange={(event) => setWord(event.target.value)}
                slotProps={{ htmlInput: { maxLength: 60 } }} />
              <Button type="submit" variant="secondary" disabled={!word.trim() || busy !== null || unavailable !== null}>
                {t('Explain a word')}
              </Button>
            </Stack>
            <Stack direction="row" spacing={1}>
              <Button onClick={() => void keep()} disabled={busy !== null || !draft.source}>{t('Keep')}</Button>
              <Button variant="secondary" onClick={discard}>{t('Discard')}</Button>
            </Stack>
          </>
        )}
      </Stack>
    </Box>
  );
}
