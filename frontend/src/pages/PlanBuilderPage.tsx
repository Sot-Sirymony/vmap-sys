import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PageNotices } from '../components/common/PageNotices';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import IconButton from '@mui/material/IconButton';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { MoreHorizontal } from 'lucide-react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router';
import useMediaQuery from '@mui/material/useMediaQuery';
import { addPlanDraft, discardPlanDraft, getPlanCapacity, getPlanDraft, restorePlanDraft, savePlanDraft } from '../api/aiPlanApi';
import { listDreams, updateDream } from '../api/dreamApi';
import { getDreamClarity } from '../api/dreamClarityApi';
import { listGoals } from '../api/goalApi';
import { listPartners } from '../api/partnerApi';
import { listSteps } from '../api/stepApi';
import { listTasks } from '../api/taskApi';
import { Breadcrumbs } from '../components/common/Breadcrumbs';
import { Button } from '../components/common/Button';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { isMissing, MissingRecord } from '../components/common/MissingRecord';
import { Loading } from '../components/common/Loading';
import { BuilderStepper, ProgressLine, type SaveState, ThingsToFix } from '../components/plan-builder/BuilderNav';
import { ClarifyStage } from '../components/plan-builder/ClarifyStage';
import { InnerStage } from '../components/plan-builder/InnerStage';
import { GoalsStage } from '../components/plan-builder/GoalsStage';
import { GapsSummary } from '../components/plan-builder/GapsSummary';
import type { NewContact } from '../components/plan-builder/NewContactsOutreach';
import { AddPlanBar } from '../components/plan-builder/AddPlanBar';
import { PlanAdded } from '../components/plan-builder/PlanAdded';
import { useLastPlanNotice } from '../components/plan-builder/UndoLastAdd';
import { useAiReview } from '../components/plan-builder/useAiReview';
import { useBeforeAdding } from '../components/plan-builder/useBeforeAdding';
import { ReviewStage } from '../components/plan-builder/ReviewStage';
import { StepsStage } from '../components/plan-builder/StepsStage';
import { TasksStage } from '../components/plan-builder/TasksStage';
import { MissingHours } from '../components/plan-builder/MissingHours';
import { WhenStage } from '../components/plan-builder/WhenStage';
import { FocusContext, type FocusRequest, useFocusField } from '../components/plan-builder/focus';
import { type FixTarget, type Problem, planProblems, stageMarks, visibleProblems } from '../components/plan-builder/problems';
import { useLeaveGuard } from '../components/plan-builder/useLeaveGuard';
import { useRuleCheck } from '../components/plan-builder/useRuleCheck';
import {
  type BuilderStage, type DraftUpdate, STAGES, applyAssistantChange, bringBack, countNew, hasDraftItem, currentStage, openOldDraft, syncWithPlan,
} from '../components/plan-builder/draftModel';
import { AiLeftLine, AiStateLine } from '../components/ai/AiStateLine';
import { AiRequestContext, useAiState } from '../components/ai/aiState';
import { HelpWithSectionButton, PlanAssistantProvider } from '../components/ai/plan-assistant/PlanAssistant';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../i18n/I18nContext';
import { shortDate } from '../i18n/formatDate';
import { tr } from '../i18n/translate';
import { askServer } from '../utils/formErrors';
import { localDateIso } from '../utils/localDate';
import type { AssistantSection, Dream, DreamClarity, Goal, PlanAddResult, PlanCapacity, PlanDraftContent, PlanStage, TaskItem, VisionStep } from '../types/vision';
import { dreamRequest } from '../utils/entityRequests';
import { PageSection } from './PageSection';
import { ICON_SIZE } from '../design/sizes';
import { scrollToPart } from '../utils/scroll';

const SAVE_DELAY_MS = 800;

/** V53 (FR-53-15): the plan assistant's section for each stage. */
const ASSISTANT_SECTION: Record<BuilderStage, AssistantSection> = {
  // V57: no AI on inner blockers (D-34-12), so step 2 has no section of its own.
  DREAM: 'CLARIFY', INNER: 'WHOLE', GOALS: 'GOALS', STEPS: 'STEPS', TASKS: 'TASKS', WHEN: 'DATES', REVIEW: 'REVIEW',
};

/**
 * V11 Phase 2: Build my plan (PB-FR-01 to PB-FR-05, PB-FR-30). Six stages on
 * one screen, any of which can be skipped or revisited. The draft starts from
 * the dream's plan, is saved on the server as the participant works, and is
 * picked up again on any device. Nothing becomes plan data until Add plan,
 * which saves everything at once (PB-FR-31) and can be undone (PB-FR-32).
 * Without AI the same stages work as a guided form.
 */
/** V35 (D-35-5): the stages a link can open; V53 (FR-53-01) maps old names to the six. */
const OPENABLE_STAGES: PlanStage[] = ['CLARIFY', 'INNER', 'GOALS', 'STEPS', 'DATES', 'DREAM', 'TASKS', 'WHEN', 'SCHEDULE', 'REVIEW'];

/** V99 (FR-99-18): the stages where AI suggests something. */
const AI_STAGES = new Set<string>(['DREAM', 'GOALS', 'STEPS', 'TASKS', 'REVIEW']);

export function PlanBuilderPage() {
  const { dreamId } = useParams();
  // V35 (D-35-5): the Plan checklist opens the builder at a stage; only the shown stage changes, never the draft.
  const [searchParams] = useSearchParams();
  const requestedStage = OPENABLE_STAGES.find((value) => value === searchParams.get('stage'));
  // V31 v1: the Dream Coach start page saved this dream and sent the participant here.
  const fromCoach = (useLocation().state as { fromCoach?: boolean } | null)?.fromCoach === true;
  const navigate = useNavigate();
  const [coachDreamOnUndo, setCoachDreamOnUndo] = useState(false);
  const id = Number(dreamId);
  const { token } = useAuth();
  const { language } = useI18n();

  const [dream, setDream] = useState<Dream | null>(null);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [steps, setSteps] = useState<VisionStep[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  // V113 (FR-113-11 to FR-113-14): one state for the page, read again after each request and on return to the tab.
  const aiState = useAiState(token);
  const refreshAi = aiState.refresh;
  const aiAvailable = aiState.ready;
  // PB-NFR-03: AI requests this session (draft) has used, and its limit.
  const [session, setSession] = useState<{ used: number; limit: number } | null>(null);
  const [content, setContent] = useState<PlanDraftContent>({ goals: [] });
  const [stage, setStage] = useState<BuilderStage>('DREAM');
  // V53 (FR-53-06): the furthest stage opened; problems show for it and the stages before it.
  const [furthest, setFurthest] = useState(0);
  // V53 (FR-53-10): the goal shown in Steps and Tasks.
  const [activeGoal, setActiveGoal] = useState<string | null>(null);
  // V76 (FR-76-37): Tasks shows only the items without hours, opened from When.
  const [addingHours, setAddingHours] = useState(false);
  const [fixesOpen, setFixesOpen] = useState(false);
  const [focus, setFocus] = useState<FocusRequest | null>(null);
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [menu, setMenu] = useState<HTMLElement | null>(null);
  const isPhone = useMediaQuery('(max-width:599.95px)');
  const [addedGoals, setAddedGoals] = useState<string[]>([]);
  const [resumed, setResumed] = useState(false);
  // V113 (FR-113-04): when the draft that was picked up was last changed, and the day it is kept until.
  const [kept, setKept] = useState<{ on: string; until: string } | null>(null);
  // V113 (FR-113-07): what Discard draft took away, for Undo while the page is open.
  const [discarded, setDiscarded] = useState<{ content: PlanDraftContent; stage: BuilderStage; furthest: number; used: number } | null>(null);
  const [restoring, setRestoring] = useState(false);
  // V113 (FR-113-24): one more each time the person asks to load the page's data again.
  const [attempt, setAttempt] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [missing, setMissing] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');
  // V76 (FR-76-49): a refused add, shown beside Add plan.
  const [addError, setAddError] = useState('');
  // V76 (FR-76-47): an item was opened from Check and add, so the way back stays in reach.
  const [fromReview, setFromReview] = useState(false);
  const [added, setAdded] = useState<PlanAddResult | null>(null);
  const [notice, setNotice] = useState('');
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  // PB-FR-27: the new To Contact partners from the last add, for outreach drafts.
  const [newContacts, setNewContacts] = useState<NewContact[]>([]);
  // PB-FR-16: hours a week and the saved plan's load, for the capacity check.
  const [capacity, setCapacity] = useState<PlanCapacity | null>(null);
  // V11 Phase 7: bumped after each draft save, so the plan assistant reads the saved draft again.
  const [savedVersion, setSavedVersion] = useState(0);
  // V56 (FR-56-17): the server's clarity check of the dream, refreshed after each saved part.
  const [clarity, setClarity] = useState<DreamClarity | null>(null);
  // V56 (FR-56-02): Your dream saves a changed field before Next, Back or a stage click.
  const flushDream = useRef<(() => Promise<boolean> | null) | null>(null);
  const registerFlush = useCallback((flush: (() => Promise<boolean> | null) | null) => {
    flushDream.current = flush;
  }, []);
  const dirty = useRef(false);
  const stageTop = useRef<HTMLDivElement>(null);
  const latest = useRef({ content, stage });
  latest.current = { content, stage };

  const loadPlan = useCallback(async () => {
    if (!token) {
      return null;
    }
    const [dreams, goalData, stepData, taskData] = await Promise.all([
      listDreams(token), listGoals(token), listSteps(token), listTasks(token),
    ]);
    const found = dreams.find((item) => item.id === id) ?? null;
    setDream(found);
    setGoals(goalData);
    setSteps(stepData);
    setTasks(taskData);
    return { found, goalData };
  }, [token, id]);

  useEffect(() => {
    if (!token) {
      return;
    }
    let cancelled = false;
    // Errors are handled inside, so nothing waits on this.
    void (async () => {
      try {
        const [plan, draft] = await Promise.all([loadPlan(), getPlanDraft(token, id)]);
        if (cancelled || !plan) {
          return;
        }
        // V76 (FR-76-14): a draft saved before V76 opens with its risks and resources as gaps on the steps.
        const startContent = openOldDraft(syncWithPlan(draft?.content ?? { goals: [] }, id, plan.goalData));
        if (fromCoach && !startContent.coachCreated) {
          dirty.current = true;
        }
        setContent(fromCoach ? { ...startContent, coachCreated: true } : startContent);
        // V31 v1: the coach has already clarified the dream, so a new plan starts at the goals.
        const start = currentStage(requestedStage ?? draft?.stage ?? (fromCoach ? 'GOALS' : 'DREAM'));
        setStage(start);
        setFurthest(Math.max(STAGES.findIndex((item) => item.id === start), draft?.stage ? STAGES.findIndex((item) => item.id === currentStage(draft.stage)) : 0));
        // V54 (FR-54-07): the Plan checklist's Fix in Build my plan names the goal to open.
        const goalId = Number(searchParams.get('goalId'));
        const linkedGoal = goalId ? startContent.goals.find((goal) => goal.existingId === goalId) : undefined;
        if (linkedGoal) {
          setActiveGoal(linkedGoal.key);
        }
        // V57 (FR-57-01, AC-57-13): ?stage=INNER opens step 2, Inner blockers.
        if (requestedStage === 'INNER') {
          setFocus({ target: { stage: 'INNER', itemKey: 'dream', field: 'inner' }, seq: 1 });
        }
        setResumed(draft !== null);
        setKept(draft ? { on: draft.updatedAt, until: draft.expiresAt } : null);
        setSession(draft ? { used: draft.aiRequestsUsed ?? 0, limit: draft.aiRequestLimit ?? 15 } : null);
        setError('');
        setMissing(!plan.found);
      } catch (loadError) {
        if (!cancelled) {
          setMissing(isMissing(loadError));
          setError(loadError instanceof Error ? tr(loadError.message) : tr('Unable to load your plan.'));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();
    getPlanCapacity(token).then((value) => !cancelled && setCapacity(value)).catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [token, id, loadPlan, fromCoach, attempt]);

  // V99 (AC-99-07): one save at a time. Two first saves at once were both a new draft, and the second was refused.
  const lastSave = useRef<Promise<unknown>>(Promise.resolve());
  const sendDraft = useCallback(() => {
    // Taken now: by the time an earlier save is done, the page may show another dream.
    const { stage: atStage, content: atContent } = latest.current;
    const sending = lastSave.current.then(() => savePlanDraft(token ?? '', id, atStage, atContent));
    lastSave.current = sending.catch(() => undefined);
    return sending;
  }, [token, id]);

  const save = useCallback(async () => {
    if (!token) {
      return;
    }
    dirty.current = false;
    setSaveState('saving');
    try {
      const saved = await sendDraft();
      setSaveState(dirty.current ? 'saving' : 'saved');
      setSavedAt(new Date());
      if (saved?.expiresAt) {
        setKept((current) => current && { ...current, until: saved.expiresAt });
      }
      if (saved?.aiRequestLimit) {
        setSession({ used: saved.aiRequestsUsed ?? 0, limit: saved.aiRequestLimit });
      }
      setSavedVersion((current) => current + 1);
    } catch {
      setSaveState('error');
    }
  }, [token, sendDraft]);

  // V113 (FR-113-14, FR-113-19): after an AI request, whatever came of it, the state and the draft's count are read again.
  const afterAiRequest = useCallback(() => {
    void refreshAi();
    if (token) {
      Promise.resolve(getPlanDraft(token, id))
        .then((draft) => draft?.aiRequestLimit && setSession({ used: draft.aiRequestsUsed ?? 0, limit: draft.aiRequestLimit }))
        .catch(() => undefined);
    }
  }, [refreshAi, token, id]);

  // PB-FR-30: save shortly after each change.
  useEffect(() => {
    if (!dirty.current) {
      return undefined;
    }
    const timer = window.setTimeout(() => void save(), SAVE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [content, stage, save]);

  const change = useCallback((update: DraftUpdate) => {
    dirty.current = true;
    setSaveState((current) => (current === 'error' ? current : 'saving'));
    setAdded(null);
    setNotice('');
    setAddError('');
    setContent((current) => (typeof update === 'function' ? update(current) : update));
  }, []);

  // V56 (FR-56-16): the same check marks Your dream, also when the Dream Coach starts the builder at Goals.
  useEffect(() => {
    if (!token || !dream) {
      return undefined;
    }
    let live = true;
    Promise.resolve(getDreamClarity(token, dream.id))
      .then((result) => live && setClarity(result ?? null))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [token, dream?.id, dream?.title, dream?.whyImportant, dream?.successDefinition, dream?.targetDate, dream?.priority]);

  /** FR-56-02: on Your dream, a changed field is saved first; a failed save keeps the user there with Try again. */
  function goTo(next: PlanStage) {
    const pending = stage === 'DREAM' ? flushDream.current?.() : null;
    if (!pending) {
      moveTo(next);
      return;
    }
    void pending.then((ok) => {
      if (ok) {
        moveTo(next);
      }
    });
  }

  /** V56 (FR-56-13, Q-56-2): Plan anyway moves on and marks Your dream Done (planned anyway). */
  function planAnyway() {
    change((current) => ({ ...current, dreamPlannedAnyway: true }));
    goTo('INNER');
  }

  /** V57 (FR-57-13): Continue records Looked (READY) and the day, for the fast path; Skip records Skipped. */
  function chooseInner(choice: 'READY' | 'SKIPPED') {
    change((current) => ({
      ...current, innerBlockers: choice, innerLookedOn: choice === 'READY' ? localDateIso() : current.innerLookedOn ?? null,
    }));
    goTo('GOALS');
  }

  function moveTo(next: PlanStage) {
    dirty.current = true;
    const target = currentStage(next);
    setStage(target);
    setAddingHours(false);
    setFromReview((current) => current && target !== 'REVIEW');
    setFurthest((current) => Math.max(current, STAGES.findIndex((item) => item.id === target)));
    scrollToPart(stageTop.current);
  }

  /** V53 (FR-53-05): opens the stage and goal of a problem, then focuses its field. */
  function showTarget(target: FixTarget) {
    setFixesOpen(false);
    setFromReview((current) => current || stage === 'REVIEW');
    goTo(target.stage);
    if (target.goalKey) {
      setActiveGoal(target.goalKey);
    }
    setFocus((current) => ({ target, seq: (current?.seq ?? 0) + 1 }));
  }
  const showMe = (problem: Problem) => showTarget(problem.target);
  useFocusField(focus);

  /** V76 (FR-76-10): a row of the gaps summary opens its goal, step and gap. */
  function openGap(goalKey: string, gapKey: string, taskKey?: string) {
    if (taskKey) {
      showTarget({ stage: 'TASKS', goalKey, itemKey: taskKey, field: 'gap' });
      return;
    }
    setActiveGoal(goalKey);
    setFocus((current) => ({ target: { stage: 'STEPS', goalKey, itemKey: gapKey, field: 'gap' }, seq: (current?.seq ?? 0) + 1 }));
  }

  // V53 (FR-53-17): flush a pending save when leaving the page inside the app.
  useEffect(() => () => {
    if (dirty.current && token) {
      void sendDraft().catch(() => undefined);
    }
  }, [token, sendDraft]);
  const guard = useLeaveGuard(saveState === 'saving' || saveState === 'error');

  async function addPlan() {
    if (!token) {
      return;
    }
    setBusy(true);
    setActionError('');
    setAddError('');
    before.startAdding();
    try {
      // The server adds what it has saved, so save the latest edits first.
      await sendDraft();
      dirty.current = false;
      const result = await addPlanDraft(token, id, before.accepted());
      before.forget();
      aiReview.clear();
      setAddedGoals(latest.current.content.goals.filter((goal) => goal.existingId == null).map((goal) => goal.title.trim()).filter(Boolean));
      setCoachDreamOnUndo(latest.current.content.coachCreated === true);
      // V76: new partners come from gaps and from the whole dream, so their names are read back by id.
      const made = result.partnerIds?.length
        ? await listPartners(token, 0, 500, false, 'updatedAt,desc').then((page) => page.content).catch(() => []) : [];
      setNewContacts((result.partnerIds ?? []).map((partnerId) => {
        const partner = made.find((item) => item.id === partnerId);
        return { partnerId, name: partner?.name || tr('New contact'), role: partner?.role ?? '' };
      }));
      const plan = await loadPlan();
      setContent(syncWithPlan({ goals: [], clarifications: latest.current.content.clarifications }, id, plan?.goalData ?? []));
      setAdded(result);
      setDiscarded(null);
      setSession(null);
      setSaveState('idle');
      // V53 (FR-53-19): the Plan added screen takes the stage area.
      window.setTimeout(() => document.getElementById('pb-added-title')?.focus(), 0);
    } catch (failure) {
      setAddError(failure instanceof Error ? tr(failure.message) : tr('Unable to add your plan.'));
      before.refused();
    } finally {
      setBusy(false);
    }
  }

  /** V76 (FR-76-52, FR-76-53): the page after an undo; the dream itself may be archived too. */
  async function undone(dreamToo: boolean) {
    if (dreamToo) {
      navigate('/dreams');
      return;
    }
    const justAdded = added !== null;
    setAdded(null);
    setNewContacts([]);
    setNotice(tr('Undone. What was just added is archived.'));
    try {
      const plan = await loadPlan();
      setContent((current) => syncWithPlan(justAdded ? { goals: [], clarifications: current.clarifications } : current, id, plan?.goalData ?? []));
    } catch (loadError) {
      setActionError(loadError instanceof Error ? tr(loadError.message) : tr('Unable to load your plan.'));
    }
  }

  async function discard() {
    if (!token) {
      return;
    }
    // A save still on its way would make the draft again.
    await lastSave.current;
    await askServer(() => discardPlanDraft(token, id), tr('Unable to discard the draft.'));
    dirty.current = false;
    setDiscarded({ content, stage, furthest, used: session?.used ?? 0 });
    setContent(syncWithPlan({ goals: [] }, id, goals));
    setStage('DREAM');
    setFurthest(0);
    setResumed(false);
    setSession(null);
    setSaveState('idle');
    before.forget();
    aiReview.clear();
    setFromReview(false);
    setNotice('');
  }

  /** V113 (FR-113-07): the draft comes back with what was typed since, and the AI requests it had used count again. */
  async function undoDiscard() {
    if (!token || !discarded) {
      return;
    }
    setRestoring(true);
    setActionError('');
    try {
      // A save of what was typed since goes first, or it would write over the draft that comes back.
      await lastSave.current;
      const back = bringBack(discarded.content, latest.current.content);
      const saved = await restorePlanDraft(token, id, discarded.stage, back, discarded.used);
      dirty.current = false;
      setContent(back);
      setStage(discarded.stage);
      setFurthest(discarded.furthest);
      setSession({ used: saved.aiRequestsUsed ?? 0, limit: saved.aiRequestLimit ?? 15 });
      setSavedAt(new Date());
      setSaveState('saved');
      setSavedVersion((current) => current + 1);
      setDiscarded(null);
      setNotice(tr('Your draft is back.'));
    } catch (failure) {
      setActionError(failure instanceof Error ? tr(failure.message) : tr('Your draft could not be brought back. Try again.'));
    } finally {
      setRestoring(false);
    }
  }

  const saveNow = useCallback(async () => {
    if (token) {
      await sendDraft();
      dirty.current = false;
      setSaveState('saved');
      setSavedAt(new Date());
    }
  }, [token, sendDraft]);
  // V53 (BR-53-15): one rule check for the whole page: stage marks, Things to fix, When and Check and add.
  const check = useRuleCheck({ content, dreamId: id, token: token ?? '', language, saveDraft: saveNow, dreamDate: dream?.targetDate });
  const problems = useMemo(() => planProblems(content, check.issues), [content, check.issues]);
  const before = useBeforeAdding({ content, problems, check, dream: dream ?? undefined, busy });
  const aiReview = useAiReview({ dreamId: id, token: token ?? '', language, saveDraft: saveNow, onRequested: afterAiRequest });
  const lastPlan = useLastPlanNotice({
    dreamId: dream?.id, dreamTitle: dream?.title ?? '', token, refresh: added === null, onUndone: (dreamToo) => void undone(dreamToo),
  });

  if (loading) {
    return <PageSection title={tr('Build my plan')} subtitle=""><Loading /></PageSection>;
  }
  if (missing) {
    return <PageSection title={tr('Build my plan')} subtitle=""><MissingRecord kind="dream" /></PageSection>;
  }
  if (error || !dream) {
    return <PageSection title={tr('Build my plan')} subtitle=""><ErrorMessage message={error || tr('Dream not found.')} tryAgain onRetry={() => {
      setError('');
      setLoading(true);
      setAttempt((current) => current + 1);
    }} /></PageSection>;
  }

  const counts = countNew(content);
  const index = STAGES.findIndex((item) => item.id === stage);
  const assistantSection = ASSISTANT_SECTION[stage];
  const currentTopic = { section: assistantSection };
  /** V31 v1 step 2 (DC-FR-42): a later target date on the dream itself, when its goals need it. */
  // When re-runs the rules when the dream's date changes.
  const moveDreamDate = async (date: string) => setDream(await updateDream(token ?? '', dream.id, { ...dreamRequest(dream), targetDate: date }));
  const showMoveError = (moveError: unknown) => setActionError(moveError instanceof Error ? tr(moveError.message) : tr('Unable to save your dream.'));
  // PB-NFR-03: past the session's limit the guide carries on as a form.
  const sessionUsedUp = session !== null && session.used >= session.limit;
  const aiReady = aiAvailable && !sessionUsedUp;
  const shown = visibleProblems(problems, furthest, stage);
  const marks = stageMarks(content, dream, steps, shown, clarity ? clarity.clearCount === clarity.partCount : undefined);
  const fixCount = shown.filter((problem) => problem.level === 'error').length;
  const stageArgs = { dream, content, onChange: change, token: token ?? '', language, aiReady };
  const goalArgs = { activeGoalKey: activeGoal, onActiveGoal: setActiveGoal, problems: shown };

  return (
    <PageSection
      title={tr('Build my plan')}
      subtitle={dream.title}
      actions={counts.total > 0 || resumed ? (
        // V53 (FR-53-18): Discard sits in a menu, away from the title.
        <>
          <IconButton aria-label={tr('More actions')} aria-haspopup="menu" onClick={(event) => setMenu(event.currentTarget)}>
            <MoreHorizontal size={ICON_SIZE.bar} />
          </IconButton>
          <Menu anchorEl={menu} open={menu !== null} onClose={() => setMenu(null)}>
            <MenuItem onClick={() => { setMenu(null); setConfirmDiscard(true); }}>{tr('Discard draft')}</MenuItem>
          </Menu>
        </>
      ) : undefined}
    >
      {/* V86 (FR-86-17): on a phone the breadcrumb is one line back; the dream's name is the subtitle. */}
      {isPhone ? (
        <Link className="crumbs-back" to="/vision-map"><span aria-hidden="true">‹ </span>{tr('All dreams')}</Link>
      ) : (
        <Breadcrumbs crumbs={[
          { label: tr('All dreams'), to: '/vision-map' },
          { label: dream.title, to: `/dreams/${dream.id}` },
          { label: tr('Build my plan') },
        ]} />
      )}
      <AiRequestContext.Provider value={afterAiRequest}>
      <PlanAssistantProvider token={token ?? ''} surface="BUILDER" dreamId={dream.id} current={currentTopic} version={savedVersion}
        onDraftChange={(assistantChange) => change((current) => applyAssistantChange(current, assistantChange))}
        onDreamSaved={setDream} draft={session} hasItem={(key) => hasDraftItem(content, key)}>
      <FocusContext.Provider value={focus}>
      <Stack spacing={2} className="plan-builder-body">
        {/* V78 (FR-78-06): the standing notices share one area above the steps. */}
        <PageNotices notices={[
          !added && lastPlan,
          resumed && !notice && !added && {
            key: 'resumed', onClose: () => setResumed(false),
            // V113 (FR-113-04): the same day as on Build my plan and the Plan checklist.
            text: kept ? tr('Picked up where you left off on {date}. Kept until {until}.', { date: shortDate(kept.on), until: shortDate(kept.until) })
              : tr('Picked up where you left off.'),
          },
        ]} />
        <Box ref={stageTop} sx={{ scrollMarginTop: 80, display: 'grid', gap: 1 }}>
          <BuilderStepper stage={stage} marks={marks} onChoose={goTo} />
          <ProgressLine stage={stage} fixCount={fixCount} onOpenFixes={() => setFixesOpen(true)} saveState={saveState} savedAt={savedAt}
            onRetry={() => void save()}
            ai={aiReady && AI_STAGES.has(stage) ? <AiLeftLine status={aiState.status} draft={session} /> : null} />
        </Box>
        {notice && <Alert severity="success">{notice}</Alert>}
        {discarded && !added && (
          <Alert severity="success" role="status" action={(
            <Button variant="text" busy={restoring} onClick={() => void undoDiscard()}>{tr('Undo')}</Button>
          )}>
            {tr('Draft discarded.')}
          </Alert>
        )}
        {actionError && <Alert severity="error">{actionError}</Alert>}
        <Card>
          <CardContent>
            {added ? (
              <PlanAdded result={added} goalTitles={addedGoals} dreamId={dream.id} dreamTitle={dream.title} newContacts={newContacts}
                aiReady={aiReady} token={token ?? ''} language={language} coachDream={coachDreamOnUndo}
                onUndone={(dreamToo) => void undone(dreamToo)}
                onBuildMore={() => { setAdded(null); setNewContacts([]); goTo('GOALS'); }} />
            ) : (
              <>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 1, flexWrap: 'wrap', mb: 2 }}>
                  <Typography variant="h6" component="h2">{`${index + 1}. ${tr(STAGES[index].label)}`}</Typography>
                  {/* V53 (FR-53-15): one role for each AI control, said in one line. V57: none on Inner blockers (D-34-12). */}
                  {stage !== 'INNER' && (
                    <Box sx={{ display: 'grid', justifyItems: 'end' }}>
                      <HelpWithSectionButton section={assistantSection} label={tr('Ask the assistant')} />
                      <Typography variant="caption" color="text.secondary">{tr('Questions about this stage, in a side panel.')}</Typography>
                    </Box>
                  )}
                </Box>
                {aiReady && stage !== 'DREAM' && stage !== 'INNER' && stage !== 'WHEN' && stage !== 'REVIEW' && (
                  <Typography variant="caption" color="text.secondary" component="p" sx={{ mt: -1.5, mb: 1.5 }}>
                    {tr('Suggest buttons fill this stage with ideas for you to approve, edit or remove.')}
                  </Typography>
                )}
                {/* V99 (FR-99-18), V113 (FR-113-11 to FR-113-13): said once, small, and only on a stage where AI would help. */}
                {AI_STAGES.has(stage) && (
                  <Box sx={{ mt: -1.5, mb: 1.5 }}>
                    <AiStateLine token={token ?? ''} state={aiState} draftLimit={sessionUsedUp ? session?.limit : null} />
                  </Box>
                )}
                {stage === 'DREAM' && (
                  <Stack spacing={2}>
                    {/* V35 (D-35-2): the same line as on the Plan checklist. */}
                    <Typography variant="body2" color="text.secondary">{tr('Build my plan builds it. The plan checklist checks it.')}</Typography>
                    <ClarifyStage {...stageArgs} onDreamChange={setDream} onDone={() => goTo('INNER')} clarity={clarity}
                      onPlanAnyway={planAnyway} registerFlush={registerFlush} />
                  </Stack>
                )}
                {/* V57 (D-57-1): inner blockers are step 2 of their own. */}
                {stage === 'INNER' && (
                  <InnerStage content={content} token={token ?? ''} dreamId={dream.id} dreamTitle={dream.title}
                    onContinue={() => chooseInner('READY')} />
                )}
                {stage === 'GOALS' && (
                  <GoalsStage {...stageArgs} planGoals={goals} planSteps={steps} onMoveDreamDate={(date) => void moveDreamDate(date).catch(showMoveError)}
                    onEditDream={() => goTo('DREAM')} onAddSteps={(key) => {
                      setActiveGoal(key);
                      goTo('STEPS');
                    }} />
                )}
                {stage === 'STEPS' && (
                  <Stack spacing={3}>
                    <StepsStage {...stageArgs} {...goalArgs} existingSteps={steps} planGoals={goals} />
                    {/* V76 (FR-76-10): every gap of the dream with its helpers, folded at the end. */}
                    <GapsSummary content={content} onChange={change} onOpenGap={openGap} />
                  </Stack>
                )}
                {stage === 'TASKS' && (addingHours ? (
                  <MissingHours content={content} onChange={change} onBack={() => goTo('WHEN')} onAll={() => setAddingHours(false)} />
                ) : <TasksStage {...stageArgs} {...goalArgs} existingSteps={steps} existingTasks={tasks} />)}
                {stage === 'WHEN' && (
                  <WhenStage dream={dream} content={content} onChange={change} existingSteps={steps} existingTasks={tasks} token={token ?? ''}
                    saveDraft={saveNow} onMoveDreamDate={moveDreamDate} onEditDream={() => goTo('DREAM')}
                    onAddHours={() => {
                      goTo('TASKS');
                      setAddingHours(true);
                    }} capacity={capacity} onCapacityChange={setCapacity} />
                )}
                {stage === 'REVIEW' && (
                  <ReviewStage content={content} onChange={change} existingSteps={steps} existingGoals={goals} dream={dream} token={token ?? ''}
                    aiReady={aiReady} check={check} before={before} aiReview={aiReview} onOpen={showTarget} />
                )}
              </>
            )}
          </CardContent>
        </Card>
        {!added && fromReview && stage !== 'REVIEW' && (
          // V76 (FR-76-47): back to the list the item was opened from.
          <Box><Button variant="secondary" onClick={() => goTo('REVIEW')}>{tr('Back to Check and add')}</Button></Box>
        )}
        {!added && (
          // V53 (FR-53-21): Back and Next stay in reach at the bottom of a phone screen.
          <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1, position: { xs: 'sticky', sm: 'static' },
            // V76 (FR-76-54): above the phone's bottom navigation, not behind it.
            bottom: 'var(--bottom-nav-height, 64px)',
            zIndex: 2, bgcolor: 'background.default', py: 1 }}>
            <Button variant="secondary" disabled={index === 0} onClick={() => goTo(STAGES[index - 1].id)}>{tr('Back')}</Button>
            {/* V56 (FR-56-18): on a phone, Plan anyway stays in reach next to Next while the dream is not fully clear. */}
            {stage === 'DREAM' && clarity && clarity.clearCount < clarity.partCount && (
              <Box sx={{ display: { xs: 'block', sm: 'none' }, ml: 'auto' }}>
                <Button variant="text" onClick={planAnyway}>{tr('Plan anyway')}</Button>
              </Box>
            )}
            {/* V57 (FR-57-13, FR-57-16): step 2 ends with Skip for now and Continue to goals, in reach on a phone. */}
            {stage === 'INNER' ? (
              <Box sx={{ display: 'flex', gap: 1, ml: 'auto', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                <Button variant="secondary" onClick={() => chooseInner('SKIPPED')}>{tr('Skip for now')}</Button>
                <Button onClick={() => chooseInner('READY')}>{tr('Continue to goals')}</Button>
              </Box>
            ) : index < STAGES.length - 1 ? <Button onClick={() => goTo(STAGES[index + 1].id)}>{tr('Next')}</Button> : (
              <AddPlanBar state={before.state} onAdd={() => void addPlan()}
                error={addError && before.somethingNew ? tr('Something changed since your last check.') : addError} />
            )}
          </Box>
        )}
      </Stack>
      </FocusContext.Provider>
      </PlanAssistantProvider>
      </AiRequestContext.Provider>
      <ThingsToFix open={fixesOpen} problems={shown} onClose={() => setFixesOpen(false)} onShowMe={showMe} />
      {guard.asking && (
        <ConfirmDialog
          title={tr('Leave without saving?')}
          message={saveState === 'error'
            ? tr('Your latest changes are not saved yet. Stay to try again, or leave and lose them.')
            : tr('Your latest changes are still saving. Stay a moment, or leave and lose them.')}
          confirmLabel={tr('Leave')}
          cancelLabel={tr('Stay')}
          danger
          onConfirm={guard.leave}
          onClose={guard.stay}
        />
      )}
      {confirmDiscard && (
        <ConfirmDialog
          title={tr('Discard this draft?')}
          message={tr('{goals} goal(s), {steps} step(s) and {tasks} task(s) you have not added will be deleted. Your saved plan is not changed.', {
            goals: countNew(content).goals, steps: countNew(content).steps, tasks: countNew(content).tasks,
          })}
          confirmLabel={tr('Discard draft')}
          danger
          onConfirm={discard}
          onClose={() => setConfirmDiscard(false)}
        />
      )}
    </PageSection>
  );
}
