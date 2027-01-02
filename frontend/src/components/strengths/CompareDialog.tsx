import { useCallback, useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router';
import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { compareWithSituation, getCurrentSituation } from '../../api/situationApi';
import { createSelfAssessmentItem, setDreamAboutWork, updateSelfAssessmentItem } from '../../api/strengthsApi';
import { useDialogAction } from '../../hooks/useDialogAction';
import { useI18n } from '../../i18n/I18nContext';
import type { ComparisonLine, CurrentSituation } from '../../types/situation';
import type { SelfAssessmentItemRequest, StrengthsProfile } from '../../types/vision';
import { AiStateLine } from '../ai/AiStateLine';
import { useAiState } from '../ai/aiState';
import { Button } from '../common/Button';
import { Disclosure } from '../common/Disclosure';
import { FormError } from '../common/FormError';
import { LoadFailed } from '../common/LoadFailed';
import { Loading } from '../common/Loading';
import { Modal } from '../common/Modal';
import { Textarea } from '../common/Textarea';
import { ComparisonRow } from './ComparisonRow';
import { SituationSummary } from './SituationSummary';
import { EMPTY_STRENGTH_FORM, StrengthItemForm } from './StrengthItemForm';

type CompareDialogProps = { token: string; profile: StrengthsProfile; onChanged: () => Promise<void>; /** With true when items were added or closed. */
  onClose: (changed: boolean) => void };

const MAX_JOB_TEXT = 6000;

/** V134 (FR-134-16 to 20): my situation beside one dream. AI can list what a dream about work or study asks for; without AI I add items myself. */
export function CompareDialog({ token, profile, onChanged, onClose }: Readonly<CompareDialogProps>) {
  const { t, language } = useI18n();
  const ai = useAiState(token);
  const action = useDialogAction();
  const [situation, setSituation] = useState<CurrentSituation | null>(null);
  const [failed, setFailed] = useState(false);
  const [aboutWork, setAboutWork] = useState(profile.aboutWork ?? null);
  const [jobText, setJobText] = useState('');
  const [lines, setLines] = useState<ComparisonLine[] | null>(null);
  const [ownOpen, setOwnOpen] = useState(false);
  // A new object empties the form after each item.
  const [blank, setBlank] = useState({ ...EMPTY_STRENGTH_FORM });
  const [added, setAdded] = useState('');

  const load = useCallback(async () => {
    try {
      setSituation(await getCurrentSituation(token));
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  const answer = (value: boolean) => action.run(async () => {
    await setDreamAboutWork(token, profile.dreamId, value);
    setAboutWork(value);
  }, t('Your answer could not be saved.'));

  async function compare() {
    await action.run(async () => setLines((await compareWithSituation(token, profile.dreamId, jobText.trim(), language)).lines), t('AI could not compare them.'));
    void ai.refresh();
  }

  /** FR-134-33: what I wrote shows now what was a gap, so the same item becomes a strength. */
  const closeGap = (line: ComparisonLine, gapId: number) => action.run(async () => {
    const gap = [...profile.whatILack, ...profile.recordedOnly].find((item) => item.id === gapId);
    await updateSelfAssessmentItem(token, gapId, {
      dreamId: profile.dreamId, kind: 'STRENGTH', description: gap?.description ?? line.asks, evidence: line.evidence ?? undefined, relevance: gap?.relevance,
      source: 'CURRENT_SITUATION', level: 'HAVE', outsideBy: gap?.outsideBy ?? undefined, outsideView: gap?.outsideView ?? undefined, outsideAgrees: gap?.outsideAgrees,
    });
    setLines((current) => current?.filter((one) => one !== line) ?? null);
    setAdded(t('Closed: {name}', { name: line.asks }));
    void onChanged();
  }, t('Unable to save this item.'));

  async function add(request: SelfAssessmentItemRequest) {
    const done = await action.run(() => createSelfAssessmentItem(token, request), t('Unable to save this item.'));
    if (done) {
      setAdded(t('Added: {name}', { name: request.description }));
      void onChanged();
    }
    return done;
  }

  const close = () => onClose(added !== '');

  const byHand = (
    <StrengthItemForm dreamId={profile.dreamId} initial={blank} editing={false} saving={action.running} locked={action.locked}
      onSubmit={(request) => void add(request).then((done) => done && setBlank({ ...EMPTY_STRENGTH_FORM }))} onCancel={close} />
  );

  return (
    <Modal title={t('Compare with my situation')} onClose={close} locked={action.locked} fullScreenOnPhone>
      <Stack spacing={2}>
        <Typography variant="body2" sx={{ fontWeight: 600 }}>{profile.dreamTitle}</Typography>
        {failed && <LoadFailed text={t('Your situation could not be loaded.')} onRetry={() => void load()} />}
        {!situation && !failed && <Loading />}
        {situation && !lines && <SituationSummary situation={situation} sentOnly={aboutWork === true} />}
        {situation && aboutWork === null && (
          <Box role="group" aria-label={t('Is this dream about work or study?')} sx={{ display: 'grid', gap: 1 }}>
            <Typography variant="body2">{t('Is this dream about work or study?')}</Typography>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Button variant="secondary" disabled={action.running} onClick={() => void answer(true)}>{t('Yes')}</Button>
              <Button variant="secondary" disabled={action.running} onClick={() => void answer(false)}>{t('No')}</Button>
            </Box>
          </Box>
        )}
        {situation && aboutWork && !lines && (
          <>
            <label>
              {t('Job or course description (optional)')}
              <Textarea rows={4} value={jobText} maxLength={MAX_JOB_TEXT} onChange={(event) => setJobText(event.target.value)} />
            </label>
            <Typography variant="body2" color="text.secondary">
              {t('AI gets this dream, its goals, this text and the situation above. The text is not kept. AI only suggests; nothing is saved before you accept it.')}
            </Typography>
            <AiStateLine token={token} state={ai} hideable={false} />
            <Box><Button disabled={!ai.ready} busy={action.running} onClick={() => void compare()}>{t('Compare with AI')}</Button></Box>
          </>
        )}
        {lines && (
          <>
            <Typography variant="body2" color="text.secondary">
              {lines.length > 0 ? t('This says what is shown in what you wrote, not how good you are. Accept what is right.')
                : t('AI found nothing new. Everything it found is on your list already.')}
            </Typography>
            {lines.map((line) => (
              <ComparisonRow key={line.asks} line={line} dreamId={profile.dreamId} busy={action.running}
                onClosed={line.gapId ? () => void closeGap(line, line.gapId!) : undefined}
                onAccept={(request) => void add(request).then((done) => done && setLines((current) => current?.filter((one) => one !== line) ?? null))}
                onReject={() => setLines(lines.filter((one) => one !== line))} />
            ))}
          </>
        )}
        <Typography variant="body2" role="status">{added}</Typography>
        <FormError failure={action.failure} slow={action.slow} />
        {situation && aboutWork === false && (
          <>
            <Typography variant="body2">
              {t('AI compares only dreams about work or study. Look at your situation above: what helps this dream, and what is missing?')}{' '}
              <Link component="button" type="button" onClick={() => void answer(true)}>{t('This dream is about work or study')}</Link>
            </Typography>
            {byHand}
          </>
        )}
        {situation && aboutWork && <Disclosure label={t('Add one yourself')} open={ownOpen} onToggle={setOwnOpen}>{byHand}</Disclosure>}
        {situation && !situation.started && <Link component={RouterLink} to="/my-situation">{t('Fill in My situation first')}</Link>}
      </Stack>
    </Modal>
  );
}
