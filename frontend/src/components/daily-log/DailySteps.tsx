import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { getTopThree, saveDailyLog } from '../../api/growthApi';
import { useI18n } from '../../i18n/I18nContext';
import type { DailyEntryRequest, DailyLog } from '../../types/growth';
import type { Goal, VisionArea, VisionStep } from '../../types/vision';
import { focusQuietly } from '../layout/pageFocus';
import { CaptureStep } from './CaptureStep';
import { DailyStep } from './DailyStep';
import { ExecuteStep } from './ExecuteStep';
import { PlanStep } from './PlanStep';
import { useProverbsLanguage } from './proverbsLanguage';
import { ReadStep, type PickedVerse } from './ReadStep';
import { ReflectStep } from './ReflectStep';
import { itemScored, stepDone, stepToOpen, stepWithBlueButton, type DailyStepId, type TopState } from './steps';

const MAX_ROUTINE_SECONDS = 3600;
const APPLIED_WORDS = { YES: 'Yes', PARTLY: 'Partly', NO: 'No' } as const;

/** A field the person is typing in. */
function typingIn(element: Element | null): boolean {
  return Boolean(element?.matches('input:not([type="checkbox"]):not([type="radio"]), textarea, [contenteditable="true"]'));
}

/** "1 of 4 done · 6 days in a row": a quiet line instead of a box (FR-101-16). */
function DayLine({ log }: Readonly<{ log: DailyLog }>) {
  const { t } = useI18n();
  const done = [log.read, log.captured, log.planned, log.reflected].filter(Boolean).length;
  const streak = log.streak === 1 ? t('1 day in a row') : t('{count} days in a row', { count: log.streak });
  return (
    <Box sx={{ mb: 2 }}>
      <Typography variant="body2" sx={{ color: 'text.secondary' }} aria-live="polite">
        {[log.date === log.today ? t('Today') : log.date, t('{done} of 4 done', { done }), ...(log.streak > 0 ? [streak] : [])].join(' · ')}
      </Typography>
      {log.complete && <Typography variant="body2" sx={{ mt: 1 }}>{t('This day is complete. Well done.')}</Typography>}
    </Box>
  );
}

/**
 * V101 (BRD 101, WP2): the five steps of one day. One is open: the next that is
 * not done. A saved step closes and the next one opens with the focus on its
 * heading; every step can be opened by hand at any time.
 */
export function DailySteps({ log, token, areas, steps, goals, evening, onLog, onReload, onAreasAdded }: Readonly<{
  log: DailyLog;
  token: string;
  areas: VisionArea[];
  steps: VisionStep[];
  goals: Goal[];
  /** V87 (FR-87-08): opened from the evening reminder, at Reflect. */
  evening: boolean;
  onLog: (log: DailyLog) => void;
  /** Loads the day again and gives it, or null when that failed. */
  onReload: () => Promise<DailyLog | null>;
  onAreasAdded: (added: VisionArea[]) => void;
}>) {
  const { t, language: appLanguage } = useI18n();
  const [proverbs, chooseProverbs] = useProverbsLanguage(appLanguage, Boolean(log.khmer));
  const [top, setTop] = useState<TopState>(undefined);
  const [open, setOpen] = useState<ReadonlySet<DailyStepId>>(() => {
    const first = evening ? 'reflect' : stepToOpen(log, undefined, new Date(), true);
    // Without the top 3 it is not known yet whether Execute comes before Reflect.
    return new Set(first && (evening || first !== 'reflect') ? [first] : []);
  });
  const [seen, setSeen] = useState(open);
  const [executePassed, setExecutePassed] = useState(false);
  const [picked, setPicked] = useState<PickedVerse | null>(null);
  const [failure, setFailure] = useState<{ step: DailyStepId; message: string } | null>(null);
  const [goTo, setGoTo] = useState<{ step: DailyStepId } | null>(evening ? { step: 'reflect' } : null);
  const headings = useRef<Partial<Record<DailyStepId, HTMLHeadingElement | null>>>({});
  const lastSave = useRef(Date.now());
  const decided = useRef(open.size > 0);

  const loadTop = useCallback(async () => {
    let next: TopState = null;
    try {
      next = await getTopThree(token, log.date);
    } catch {
      // The Execute step says so, with Retry; the other steps work without it.
    }
    setTop(next);
    return next;
  }, [token, log.date]);

  useEffect(() => {
    void loadTop().then((next) => {
      setExecutePassed(stepDone('execute', log, next));
      if (decided.current) return;
      decided.current = true;
      const first = stepToOpen(log, next, new Date());
      if (first) show(first);
    });
    // Once, when the day opens; after that the person and the saves decide.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadTop]);

  // FR-101-09: the heading of the step that opened, at the top of the screen.
  useEffect(() => {
    const heading = goTo && headings.current[goTo.step];
    if (!heading) return;
    focusQuietly(heading);
    heading.scrollIntoView?.({ block: 'start' });
  }, [goTo]);

  function show(step: DailyStepId, close?: DailyStepId) {
    setSeen((current) => new Set([...current, step]));
    setOpen((current) => new Set([...current].filter((one) => one !== close).concat(step)));
  }

  function toggle(step: DailyStepId) {
    decided.current = true;
    if (open.has(step)) setOpen(new Set([...open].filter((one) => one !== step)));
    else show(step);
  }

  /** FR-101-09: closes the saved step and opens the next. `typing` had the focus when the save started. */
  function goOn(from: DailyStepId, day: DailyLog, typing: Element | null, passed = executePassed) {
    const now = document.activeElement;
    // Nothing opens or closes while the person is already typing somewhere else.
    if (now !== typing && typingIn(now)) return;
    const next = stepToOpen(day, top, new Date(), passed);
    if (next) show(next, from);
    else setOpen((current) => new Set([...current].filter((one) => one !== from)));
    setGoTo({ step: next ?? from });
  }

  /** `closes`: this save finishes the step; the smaller choices inside Plan do not. */
  async function save(step: DailyStepId, request: DailyEntryRequest, closes = true) {
    setFailure(null);
    const typing = document.activeElement;
    // GS-NFR-02: time on the routine since the last save, so the median routine can be measured.
    const seconds = Math.min(MAX_ROUTINE_SECONDS, Math.round((Date.now() - lastSave.current) / 1000));
    lastSave.current = Date.now();
    try {
      const next = await saveDailyLog(token, log.date, { ...request, addRoutineSeconds: seconds });
      onLog(next);
      if (closes) goOn(step, next, typing);
    } catch (error) {
      setFailure({ step, message: error instanceof Error ? error.message : t('Unable to save.') });
    }
  }

  const dreamSteps = useMemo(() => {
    if (!log.currentDreamId) return [];
    const goalIds = new Set(goals.filter((goal) => goal.dreamId === log.currentDreamId).map((goal) => goal.id));
    return steps.filter((step) => goalIds.has(step.goalId) && step.status !== 'COMPLETED');
  }, [log.currentDreamId, goals, steps]);

  const done = (step: DailyStepId) => stepDone(step, log, top);
  const blue = stepWithBlueButton(open, log, top, executePassed);

  /** The state in words, with a short result once the step is done (FR-101-08). */
  function stateOf(step: DailyStepId): string {
    if (step === 'execute') {
      if (top === null) return t('Unable to load your top 3.');
      if (!top) return '';
      if (top.items.length === 0) return t('Nothing to score: no top 3 today');
      return t('{done} of {total} scored', { done: top.items.filter(itemScored).length, total: top.items.length });
    }
    if (!done(step)) return t('Not done');
    const applied = log.entry?.applied;
    const result = {
      read: undefined, capture: log.verseOfDay?.reference, plan: log.entry?.actionText,
      reflect: applied ? t(APPLIED_WORDS[applied]) : undefined,
    }[step];
    return result ? t('Done: {result}', { result }) : t('Done');
  }

  const step = (id: DailyStepId) => ({
    state: stateOf(id), done: done(id), open: open.has(id), seen: seen.has(id), onToggle: () => toggle(id),
    error: failure?.step === id ? failure.message : undefined,
    headingRef: (element: HTMLHeadingElement | null) => {
      headings.current[id] = element;
    },
  });

  return (
    <>
      <DayLine log={log} />
      <DailyStep title={t('1. Read: Proverbs {chapter}', { chapter: log.chapter })} {...step('read')}>
        <ReadStep log={log} primary={blue === 'read'} language={proverbs} onLanguage={chooseProverbs} picked={picked} onPick={setPicked} onRead={() => void save('read', { readDone: true })}
          onCapture={() => {
            show('capture', 'read');
            setGoTo({ step: 'capture' });
          }} />
      </DailyStep>
      <DailyStep title={t('2. Capture: your verse of the day')} {...step('capture')}>
        <CaptureStep log={log} primary={blue === 'capture'} language={proverbs} areas={areas} token={token} picked={picked} onPick={setPicked} onAreasAdded={onAreasAdded}
          onSaved={() => {
            const typing = document.activeElement;
            void onReload().then((next) => next && goOn('capture', next, typing));
          }} />
      </DailyStep>
      <DailyStep title={t('3. Plan: one action for today')} {...step('plan')}>
        <PlanStep log={log} primary={blue === 'plan'} dreamSteps={dreamSteps} token={token} top={top}
          onSave={(request) => void save('plan', request, 'actionText' in request)}
          onTopChanged={async () => {
            await loadTop();
            setExecutePassed(false);
          }} />
      </DailyStep>
      <DailyStep title={t('4. Execute: score your top 3')} {...step('execute')}>
        <ExecuteStep token={token} date={log.date} primary={blue === 'execute'} top={top} onTop={setTop}
          onReload={async () => {
            await loadTop();
          }}
          onDone={() => {
            setExecutePassed(true);
            goOn('execute', log, document.activeElement, true);
          }} />
      </DailyStep>
      <DailyStep title={t('5. Reflect: this evening')} {...step('reflect')}>
        <ReflectStep log={log} primary={blue === 'reflect'} onSave={(request) => void save('reflect', request)} />
      </DailyStep>
    </>
  );
}
