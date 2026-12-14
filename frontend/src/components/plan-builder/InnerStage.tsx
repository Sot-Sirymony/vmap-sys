import { useCallback, useEffect, useRef, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import FormControlLabel from '@mui/material/FormControlLabel';
import Link from '@mui/material/Link';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import Typography from '@mui/material/Typography';
import { getChainAssessments, saveChainAssessment } from '../../api/chainAssessmentApi';
import { archiveHabit } from '../../api/habitApi';
import { archiveInnerBlocker, createInnerBlocker, listInnerBlockers, makeInnerBlockerHabit } from '../../api/innerBlockerApi';
import { formatDate } from '../../i18n/formatDate';
import { tr } from '../../i18n/translate';
import type { ChainAssessment, ChainScoreKey, InnerBlocker, PlanDraftContent } from '../../types/vision';
import { PRACTICE_PROGRAM } from '../../utils/assessmentContent';
import { CHAINS, chainScore } from '../../utils/chains';
import { localDateIso } from '../../utils/localDate';
import { Button } from '../common/Button';
import { Loading } from '../common/Loading';
import { habitNameFrom } from '../inner-blockers/InnerBlockerList';
import { InnerBlockerForm } from '../inner-blockers/InnerBlockerForm';
import type { DraftUpdate } from './draftModel';
import {
  KIND_TITLES, PRACTICE_TEMPLATES, chainsToWatch, fastPath, isStale, latestTake, shortDreamTitle,
} from './innerStep';
import { Disclosure } from './parts';

export { chainsToWatch } from './innerStep';

type Props = {
  content: PlanDraftContent;
  onChange?: (update: DraftUpdate) => void;
  token: string;
  /** V34 (D-34-8): the draft's dream; blockers named here are saved for it. */
  dreamId?: number;
  /** FR-57-07: the dream's title, named in each practice. */
  dreamTitle?: string;
  today?: Date;
  /** FR-57-13: Continue to goals (records Looked). Used by the fast path and "Nothing stands out". */
  onContinue?: () => void;
};

const chainOf = (key: ChainScoreKey) => CHAINS.find((chain) => chain.key === key);
const dayText = (date: string) => formatDate(new Date(`${date.slice(0, 10)}T00:00:00`), { year: true });
const SCALE = [1, 2, 3, 4, 5];

/**
 * V57: step 2 of Build my plan, Inner blockers (D-57-1). What might hold the
 * user back inside, looked at kindly and quickly, without leaving the
 * builder: the six-statement check in place (FR-57-04), each named chain
 * explained by the user's own score (FR-57-05, FR-57-06), a practice for this
 * dream (FR-57-07), This is me or a short Add my own (FR-57-08, FR-57-09), a
 * one-tap daily habit (FR-57-10) and this dream's blockers (FR-57-11). A
 * returning user passes in one tap (FR-57-14). It names, never diagnoses
 * (D-31-7), uses no AI (D-34-12) and says it is private (D-34-11). Continue
 * and Skip sit in the page's bottom bar (FR-57-13, FR-57-16).
 */
export function InnerStage({ content, token, dreamId, dreamTitle = '', today = new Date(), onContinue }: Props) {
  const [takes, setTakes] = useState<ChainAssessment[] | null>(null);
  const [blockers, setBlockers] = useState<InnerBlocker[]>([]);
  const [loadError, setLoadError] = useState('');
  // FR-57-14: decided once, from what was there when the step opened, so
  // saving a blocker here never turns the step into the fast path.
  const [fast, setFast] = useState<{ lookedOn: string } | null>(null);
  const opened = useRef({ content, today });
  const [checkOpen, setCheckOpen] = useState(false);
  const [notNow, setNotNow] = useState(false);
  const [scores, setScores] = useState<Partial<Record<ChainScoreKey, number>>>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [dismissed, setDismissed] = useState<ChainScoreKey[]>([]);
  const [justSaved, setJustSaved] = useState<number | null>(null);
  const [cardError, setCardError] = useState<{ key: string; message: string } | null>(null);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<InnerBlocker | null>(null);
  const [habitNote, setHabitNote] = useState<{ blockerId: number; habitId?: number; error?: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoadError('');
    try {
      const [summary, own] = await Promise.all([
        getChainAssessments(token),
        dreamId === undefined ? Promise.resolve([] as InnerBlocker[])
          : listInnerBlockers(token, { status: 'ACTIVE', dreamId, includeAllDreams: true }),
      ]);
      const loadedTakes = summary?.assessments ?? [];
      const loadedBlockers = own ?? [];
      setTakes(loadedTakes);
      setBlockers(loadedBlockers);
      setFast(dreamId === undefined ? null : fastPath(opened.current.content, latestTake(loadedTakes),
        loadedBlockers.filter((item) => item.status === 'ACTIVE' && !item.archived), dreamId, opened.current.today));
    } catch (error) {
      setLoadError(error instanceof Error ? tr(error.message) : tr('Unable to load your check.'));
    }
  }, [token, dreamId]);

  useEffect(() => {
    void load();
  }, [load]);

  const latest = latestTake(takes);
  const stale = isStale(latest, today);
  const watch = stale ? [] : chainsToWatch(latest);
  const active = blockers.filter((item) => item.status === 'ACTIVE' && !item.archived);
  const dreamName = shortDreamTitle(dreamTitle);
  const practiceFor = (key: ChainScoreKey) => tr(PRACTICE_TEMPLATES[key], { dream: dreamName });
  const showCheck = takes !== null && !notNow && (latest === undefined || checkOpen);

  async function saveCheck() {
    if (!CHAINS.every((chain) => scores[chain.key] !== undefined)) {
      return;
    }
    setSaving(true);
    setSaveError('');
    try {
      // Q-57-3: the same record the Assessment page shows.
      const saved = await saveChainAssessment(token, {
        takenOn: localDateIso(today),
        settlingScore: scores.settlingScore as number,
        fearScore: scores.fearScore as number,
        criticismScore: scores.criticismScore as number,
        prioritiesScore: scores.prioritiesScore as number,
        persistenceScore: scores.persistenceScore as number,
        visionScore: scores.visionScore as number,
      });
      setTakes((current) => [...(current ?? []), saved]);
      setScores({});
      setCheckOpen(false);
      setDismissed([]);
    } catch (error) {
      // FR-57-15: the ratings stay, with Try again.
      setSaveError(error instanceof Error ? tr(error.message) : tr('Unable to save your check.'));
    } finally {
      setSaving(false);
    }
  }

  async function thisIsMe(key: ChainScoreKey) {
    if (dreamId === undefined) {
      return;
    }
    setBusy(true);
    setCardError(null);
    try {
      const saved = await createInnerBlocker(token, {
        blocker: tr(KIND_TITLES[key]), showsUp: '', practice: practiceFor(key), chainKey: key, dreamId,
      });
      setBlockers((current) => [...current, saved]);
      setJustSaved(saved.id);
    } catch (error) {
      // FR-57-08: the 10-active limit (or any refusal) shows in place.
      setCardError({ key, message: error instanceof Error ? tr(error.message) : tr('Unable to save this blocker.') });
    } finally {
      setBusy(false);
    }
  }

  async function undoSave(blocker: InnerBlocker) {
    setBusy(true);
    try {
      await archiveInnerBlocker(token, blocker.id, true);
      setBlockers((current) => current.filter((item) => item.id !== blocker.id));
      setJustSaved(null);
    } catch (error) {
      setCardError({ key: String(blocker.id), message: error instanceof Error ? tr(error.message) : tr('Unable to undo.') });
    } finally {
      setBusy(false);
    }
  }

  async function makeHabit(blocker: InnerBlocker) {
    setBusy(true);
    setHabitNote(null);
    const name = blocker.chainKey ? tr(PRACTICE_PROGRAM[blocker.chainKey].habit) : habitNameFrom(blocker.practice);
    try {
      const saved = await makeInnerBlockerHabit(token, blocker.id, localDateIso(today), name);
      setBlockers((current) => current.map((item) => (item.id === saved.id ? saved : item)));
      setHabitNote({ blockerId: blocker.id, habitId: saved.habitId ?? undefined });
    } catch (error) {
      // FR-57-10, AC-57-07: the habits limit message, in place.
      setHabitNote({ blockerId: blocker.id, error: error instanceof Error ? tr(error.message) : tr('Unable to add the habit.') });
    } finally {
      setBusy(false);
    }
  }

  async function undoHabit(blocker: InnerBlocker, habitId: number) {
    setBusy(true);
    try {
      await archiveHabit(token, habitId);
      setBlockers((current) => current.map((item) => (item.id === blocker.id ? { ...item, habitArchived: true } : item)));
      setHabitNote(null);
    } catch (error) {
      setHabitNote({ blockerId: blocker.id, error: error instanceof Error ? tr(error.message) : tr('Unable to undo.') });
    } finally {
      setBusy(false);
    }
  }

  function savedBlocker(saved: InnerBlocker) {
    setBlockers((current) => (current.some((item) => item.id === saved.id)
      ? current.map((item) => (item.id === saved.id ? saved : item))
      : [...current, saved]));
    setAdding(false);
    setEditing(null);
  }

  // ---------- pieces ----------

  const intro = (
    <>
      <Typography id="pb-inner-title" variant="h6" component="h3">{tr('What might hold you back inside?')}</Typography>
      <Typography variant="body2">{tr('Two minutes, private to you. Gaps in skill or money come later, on the steps.')}</Typography>
      {/* FR-57-03: privacy, said plainly before any question (D-34-11, D-34-12). */}
      <Typography variant="body2" color="text.secondary" data-testid="inner-privacy">
        {tr('Private. Your coach sees this only if you share your journals. Never in your plan PDF. Never sent to AI.')}
      </Typography>
    </>
  );

  const checkForm = (
    <Box component="section" aria-labelledby="pb-inner-check" sx={{ display: 'grid', gap: 1.5 }}>
      <Typography id="pb-inner-check" variant="subtitle1" component="h4">
        {tr('Rate each from 1 (not like me) to 5 (very like me).')}
      </Typography>
      {CHAINS.map((chain) => {
        const labelId = `pb-inner-q-${chain.key}`;
        return (
          <Box key={chain.key} sx={{ display: 'grid', gap: 0.5 }}>
            <Typography id={labelId} variant="body2">{tr(chain.question)}</Typography>
            <RadioGroup row aria-labelledby={labelId} value={scores[chain.key] === undefined ? '' : String(scores[chain.key])}
              onChange={(event) => setScores((current) => ({ ...current, [chain.key]: Number(event.target.value) }))}>
              {SCALE.map((value) => (
                <FormControlLabel key={value} value={String(value)} label={String(value)} labelPlacement="bottom"
                  control={<Radio sx={{ minWidth: 44, minHeight: 44 }} />} sx={{ mx: 0, minWidth: 44 }} />
              ))}
            </RadioGroup>
          </Box>
        );
      })}
      <Typography variant="caption" color="text.secondary">{tr('1 = not like me, 5 = very like me')}</Typography>
      {saveError && (
        <Alert severity="error" action={<Button variant="text" onClick={() => void saveCheck()}>{tr('Try again')}</Button>}>{saveError}</Alert>
      )}
      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
        <Button disabled={saving || !CHAINS.every((chain) => scores[chain.key] !== undefined)} onClick={() => void saveCheck()}>
          {saving ? tr('Saving…') : tr('See my result')}
        </Button>
        <Button variant="secondary" onClick={() => {
          setNotNow(true);
          setCheckOpen(false);
        }}>{tr('Not now')}</Button>
      </Box>
    </Box>
  );

  function chainCard(key: ChainScoreKey) {
    const chain = chainOf(key);
    const score = chainScore(latest, key);
    const saved = active.find((item) => item.chainKey === key && (item.dreamId === dreamId || item.dreamId == null));
    if (!saved && dismissed.includes(key)) {
      return (
        <Typography key={key} variant="body2" color="text.secondary">
          {tr(KIND_TITLES[key])}: {tr('OK, not this one.')}
        </Typography>
      );
    }
    return (
      <Box key={key} component="section" aria-labelledby={`pb-inner-chain-${key}`} data-testid={`inner-chain-${key}`}
        sx={{ p: 1.5, border: 1, borderColor: 'divider', borderRadius: 'var(--style-radius-control)', display: 'grid', gap: 0.75 }}>
        <Typography id={`pb-inner-chain-${key}`} variant="subtitle2" component="h4">{tr(KIND_TITLES[key])}</Typography>
        <Typography variant="body2" color="text.secondary">
          {tr("You rated '{statement}' {score} of 5.", { statement: tr(chain?.question ?? ''), score: score ?? '' })}
        </Typography>
        <Typography variant="body2">{practiceFor(key)}</Typography>
        {saved ? (
          <Box role="status" sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
            <Typography variant="body2" color="success.main">{tr('Saved as your blocker.')}</Typography>
            <Button variant="text" disabled={busy} onClick={() => setEditing(saved)}>{tr('Edit')}</Button>
            {justSaved === saved.id && <Button variant="text" disabled={busy} onClick={() => void undoSave(saved)}>{tr('Undo')}</Button>}
          </Box>
        ) : dreamId !== undefined && (
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            <Button disabled={busy} onClick={() => void thisIsMe(key)}>{tr('This is me')}</Button>
            <Button variant="secondary" disabled={busy} onClick={() => setDismissed((current) => [...current, key])}>{tr('Not really')}</Button>
          </Box>
        )}
        {cardError?.key === key && <Alert severity="warning">{cardError.message}</Alert>}
      </Box>
    );
  }

  const others = latest && !stale ? CHAINS.filter((chain) => !watch.includes(chain.key) && chainScore(latest, chain.key) !== null) : [];

  const result = latest && !stale && !showCheck && (
    <Box sx={{ display: 'grid', gap: 1 }}>
      <Typography variant="body2">{tr('From your check on {date}.', { date: dayText(latest.takenOn) })}</Typography>
      {watch.length === 0 ? (
        <Alert severity="success" icon={false}
          action={onContinue && <Button onClick={onContinue}>{tr('Continue')}</Button>}>
          {tr('Nothing stands out right now. Good.')}
        </Alert>
      ) : watch.map(chainCard)}
      {others.length > 0 && (
        <Disclosure label={tr('Your other results')}>
          {others.map((chain) => (
            <Typography key={chain.key} variant="body2">
              {tr('{title}: {score} of 5', { title: tr(KIND_TITLES[chain.key]), score: chainScore(latest, chain.key) ?? '' })}
            </Typography>
          ))}
        </Disclosure>
      )}
      <Box>
        <Button variant="text" onClick={() => setCheckOpen(true)}>{tr('Take the check again')}</Button>
      </Box>
    </Box>
  );

  const oldCheck = takes !== null && latest !== undefined && stale && !checkOpen && (
    <Box sx={{ display: 'grid', gap: 1 }}>
      <Typography variant="body2">
        {tr('Your last check was on {date}, more than three months ago.', { date: dayText(latest.takenOn) })}
      </Typography>
      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
        <Button onClick={() => {
          setCheckOpen(true);
          setNotNow(false);
        }}>{tr('Take it again')}</Button>
      </Box>
    </Box>
  );

  const skippedCheck = takes !== null && latest === undefined && notNow && (
    <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
      <Typography variant="body2">{tr('You can take the check any time.')}</Typography>
      <Button variant="text" onClick={() => setNotNow(false)}>{tr('Take the 2-minute check')}</Button>
    </Box>
  );

  const forDream = active.filter((item) => item.dreamId === dreamId || item.dreamId == null);
  const ownList = dreamId !== undefined && (
    <Box component="section" aria-labelledby="pb-inner-own" sx={{ display: 'grid', gap: 1 }}>
      <Typography id="pb-inner-own" variant="subtitle2" component="h4">{tr('For this dream ({count})', { count: forDream.length })}</Typography>
      {forDream.map((blocker) => {
        const liveHabit = blocker.habitId && !blocker.habitArchived;
        const note = habitNote?.blockerId === blocker.id ? habitNote : null;
        return editing?.id === blocker.id ? (
          <InnerBlockerForm key={blocker.id} token={token} initial={editing} onSaved={savedBlocker} onCancel={() => setEditing(null)} compact />
        ) : (
          <Box key={blocker.id} sx={{ display: 'grid', gap: 0.25, pb: 1, borderBottom: 1, borderColor: 'divider' }}
            data-testid="inner-own-blocker">
            <Typography variant="body2" sx={{ fontWeight: 600 }}>{blocker.blocker}</Typography>
            <Typography variant="body2">{blocker.practice}</Typography>
            {blocker.dreamId == null && <Typography variant="caption" color="text.secondary">{tr('For all my dreams')}</Typography>}
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
              <Button variant="text" disabled={busy} onClick={() => setEditing(blocker)}
                aria-label={tr('Edit {name}', { name: blocker.blocker })}>{tr('Edit')}</Button>
              {liveHabit ? (
                <Typography variant="caption" color="text.secondary">{tr('Daily habit: {name}', { name: blocker.habitName ?? '' })}</Typography>
              ) : (
                <Button variant="text" disabled={busy} onClick={() => void makeHabit(blocker)}>{tr('Make it a daily habit')}</Button>
              )}
            </Box>
            {note?.habitId && liveHabit && (
              <Box role="status" sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                <Typography variant="caption" color="success.main">{tr("Added to Today's habits.")}</Typography>
                <Button variant="text" disabled={busy} onClick={() => void undoHabit(blocker, note.habitId as number)}>{tr('Undo')}</Button>
              </Box>
            )}
            {note?.error && <Alert severity="warning">{note.error}</Alert>}
          </Box>
        );
      })}
      {editing && !forDream.some((item) => item.id === editing.id) && (
        <InnerBlockerForm token={token} initial={editing} onSaved={savedBlocker} onCancel={() => setEditing(null)} compact />
      )}
      {adding ? (
        <InnerBlockerForm token={token} fixedDreamId={dreamId} onSaved={savedBlocker} onCancel={() => setAdding(false)} compact />
      ) : (
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
          <Button variant="secondary" onClick={() => setAdding(true)}>{tr('Add my own')}</Button>
          {/* FR-57-11, FR-57-12: the full list opens in a new tab, so the plan stays open here. */}
          <Link href="/assessment#my-inner-blockers" target="_blank" rel="noopener" variant="body2">{tr('Manage all inner blockers')}</Link>
        </Box>
      )}
    </Box>
  );

  return (
    <Box component="section" id="pb-dream-inner" tabIndex={-1} aria-labelledby="pb-inner-title" sx={{ display: 'grid', gap: 1.5 }}
      data-testid="inner-step">
      {intro}
      {takes === null && !loadError && <Loading />}
      {loadError && (
        <Alert severity="error" action={<Button variant="text" onClick={() => void load()}>{tr('Try again')}</Button>}>{loadError}</Alert>
      )}
      {fast ? (
        // FR-57-14: nothing new since the user last looked; one tap to go on.
        <Box sx={{ display: 'grid', gap: 1 }} data-testid="inner-fast-path">
          <Typography variant="body2">{tr('You looked at this on {date}. Nothing changed?', { date: dayText(fast.lookedOn) })}</Typography>
          {forDream.length > 0 && (
            <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
              {forDream.map((item) => <li key={item.id}><Typography variant="body2">{item.blocker}</Typography></li>)}
            </Box>
          )}
          <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
            {onContinue && <Button onClick={onContinue}>{tr('Continue')}</Button>}
            <Button variant="secondary" onClick={() => setFast(null)}>{tr('Look again')}</Button>
          </Box>
        </Box>
      ) : takes !== null && (
        <>
          {showCheck && checkForm}
          {oldCheck}
          {skippedCheck}
          {result}
          {ownList}
          <Typography variant="caption" color="text.secondary">
            {tr('This is a practice, not a diagnosis. If something feels heavy, talk to your coach or someone you trust.')}{' '}
            <Link href={dreamId === undefined ? '/assessment' : `/assessment?from=build&dreamId=${dreamId}`} target="_blank" rel="noopener">
              {tr('More about the six chains')}
            </Link>
          </Typography>
        </>
      )}
      {/* FR-57-13: what the two buttons in the bar below mean. */}
      <Typography variant="caption" color="text.secondary">
        {tr('Continue: you have looked at this. Skip: you can come back from the stepper; your plan check will remind you once.')}
      </Typography>
      {content.innerBlockers === 'SKIPPED' && (
        <Typography variant="caption" color="text.secondary">{tr('You skipped this for now. You can come back any time.')}</Typography>
      )}
    </Box>
  );
}
