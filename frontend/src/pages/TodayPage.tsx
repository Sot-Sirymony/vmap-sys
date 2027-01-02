import { listCommunicationMessages } from '../api/communicationApi';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { AlarmClock, Ban, CircleCheck, CircleDashed, Hourglass, MoreHorizontal, Plus, Star, X } from 'lucide-react';
import { getAiStatus } from '../api/aiApi';
import { getReminderDevices } from '../api/reminderDeviceApi';
import { listSlippingSteps } from '../api/aiPlanApi';
import { listMyCoachComments } from '../api/cohortApi';
import { useCoachAlertNotice } from '../components/coaching/useCoachAlertNotice';
import { getTodayPreferences } from '../api/dailyPlanApi';
import { archiveObstacle, getObstacle } from '../api/obstacleApi';
import { archiveStep, getStep } from '../api/stepApi';
import { archiveTask, getTask } from '../api/taskApi';
import { CatchUpDialog } from '../components/today/CatchUpDialog';
import { MoveDatesDialog } from '../components/move/MoveDatesDialog';
import { showPausedLine } from '../components/today/pausedLine';
import { BreakDownDialog } from '../components/coaching/BreakDownDialog';
import { FirstPlanBlock } from '../components/today/FirstPlanBlock';
import { useFirstPlan } from '../components/today/firstPlan';
import { FocusFullChoice } from '../components/today/FocusFullChoice';
import { Button } from '../components/common/Button';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { Loading } from '../components/common/Loading';
import { CoachCommentsCard } from '../components/common/CoachCommentsCard';
import { NextStepCard } from '../components/ai/NextStepCard';
import { SlippingStepsCard } from '../components/ai/SlippingStepsCard';
import { MarkBlockedDialog } from '../components/ai/MarkBlockedDialog';
import { GetHelpWindow } from '../components/obstacles/GetHelpWindow';
import { DueRequestsLine } from '../components/today/DueRequestsLine';
import { usePlanRecordDrawer } from '../components/record-detail/usePlanRecordDrawer';
import { AddToTodayDialog } from '../components/today/AddToTodayDialog';
import { AlsoToday } from '../components/today/AlsoToday';
import { CheckInBlock } from '../components/today/CheckInBlock';
import { CloseDayDialog } from '../components/today/CloseDayDialog';
import { CustomiseTodayDialog, rememberStartOnToday } from '../components/today/CustomiseTodayDialog';
import { DayPanel } from '../components/today/DayPanel';
import { DayLoad } from '../components/today/DayLoad';
import { DayGroup } from '../components/today/DayGroup';
import { HabitsBlock } from '../components/today/HabitsBlock';
import useMediaQuery from '@mui/material/useMediaQuery';
import { NoticesBlock, type Notice } from '../components/today/NoticesBlock';
import { FOCUS_LIMIT, PlanMyDayDialog } from '../components/today/PlanMyDayDialog';
import { DailyLogTodayCard } from '../components/growth/DailyLogTodayCard';
import { NextDreamStepCard } from '../components/today/NextDreamStepCard';
import { SceneQuickButton } from '../components/serenity/SceneQuickButton';
import { TodayHero } from '../components/today/TodayHero';
import { TodayRow } from '../components/today/TodayRow';
import {
  addDaysIso, catchUpItems, dayCounts, dayText, EVENING_HOUR, hiddenNotices, hideNotArriving, hideNotice, hidePlanInvite, itemKey, loadOf, NOT_ARRIVING, notArrivingHidden,
  offerCatchUp, planInviteHidden,
  comingUpLabel, filterGroups, type DayFilter, type DayGroupName, whyLine } from '../components/today/todayModel';
import { TodayLook } from '../components/today/TodayLook';
import { TimeZoneNotice } from '../components/today/TimeZoneNotice';
import { WeekStrip } from '../components/today/WeekStrip';
import { WeekTopThree } from '../components/today/WeekTopThree';
import { useTodayDay } from '../components/today/useTodayDay';
import { useAuth } from '../context/AuthContext';
import { useArchive } from '../context/ArchiveContext';
import { useToast } from '../context/ToastContext';
import { useStatusUndo } from '../hooks/useStatusUndo';
import { changeBetween, readRecord } from '../utils/statusChange';
import { useFollowUps } from '../hooks/useFollowUps';
import { usePersonZone } from '../hooks/usePersonZone';
import { useInterfaceStyle } from '../hooks/useInterfaceStyle';
import { useMinute } from '../hooks/useMinute';
import { formatTime } from '../i18n/formatDate';
import { tr } from '../i18n/translate';
import { useI18n } from '../i18n/I18nContext';
import type { DailyPlanItem, MarkBlockedResult, Obstacle, ObstacleType, TaskItem, TodayBlock, TodayPreferences, VisionStep } from '../types/vision';
import { archiveQuestion } from '../utils/archiveTexts';
import { localDateIso, personNow } from '../utils/localDate';
import { guidePath } from '../utils/planChain';
import { PageSection } from './PageSection';
import { ICON_SIZE } from '../design/sizes';
import { scrollToPart } from '../utils/scroll';
import { serenityGreeting } from '../utils/serenityGreeting';

/** FR-52-08: what can be missing when I'm blocked. */
const BLOCKED_KINDS: ObstacleType[] = ['KNOWLEDGE', 'SKILL', 'TIME', 'MONEY', 'DECISION', 'PARTNER', 'MOTIVATION'];
/** FR-52-20: past this many late items, suggest moving the ones that can wait. */
const MANY_LATE = 5;
/** BRD 131 (FR-131-07): the notices that stand above both columns. */
const URGENT_NOTICES = ['wellbeing', 'catchup'];

// V111 (FR-111-15): a coming day's panel is named by its date; the Tomorrow button opens the next day's.
type Panel = 'coach' | 'slipping' | 'choose' | { day: string } | null;

/** FR-55-12: everything shows until the user hides it. */
const DEFAULT_PREFERENCES: TodayPreferences = { hiddenBlocks: [], startOnToday: false };

/**
 * V55 (BRD 55) adds Plan my day, Focus, Stuck, Waiting on others, In
 * progress, Coming up, the day's load, Add to today, This week and Customise
 * Today. Each item shows once, in the first group that fits (FR-55-03).
 *
 * FR-67, rebuilt in V52 (BRD 52): the one page for the day, built to take
 * under five minutes on a phone (BRD 8 NFR-01). The order never changes
 * (FR-52-02): summary, notices, Your day (Late, Due today, Done today), Also
 * today, Check-in, Habits, Close the day.
 */
export function TodayPage() {
  const { t } = useI18n();
  const { token, user } = useAuth();
  const archives = useArchive();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [date, setDate] = useState(() => localDateIso());
  const [newDay, setNewDay] = useState(false);
  const day = useTodayDay(token, date);
  const { plan, groups } = day;
  // V99 (FR-99-12 to FR-99-15): a person without a dream is welcomed; without a task, shown the next line.
  const hasTask = Object.values(groups).some((items) => items.some((item) => item.kind === 'TASK')) || plan?.nextDue?.kind === 'TASK';
  const first = useFirstPlan(token, user?.id, hasTask, Boolean(plan));
  const isNew = first.plan.state === 'new';
  const firstPlanShown = !first.hidden && (isNew || first.plan.state === 'building');
  const followUps = useFollowUps(token);
  const alerts = useCoachAlertNotice(token, user);
  const drawer = usePlanRecordDrawer(() => void day.load());
  const [hidden, setHidden] = useState<string[]>(() => hiddenNotices(date));
  // V86 (FR-86-12, D-86-3): on a phone the reminders fold into one line under Focus.
  const isPhone = useMediaQuery('(max-width:599.95px)');
  const [dailyLogShown, setDailyLogShown] = useState(false);
  const [remindersOpen, setRemindersOpen] = useState(false);
  // BRD 131 (D-131-2): the Modern and Orbit styles head Today with a navy banner.
  const { todayHead } = useInterfaceStyle();
  const banner = todayHead === 'banner';
  // BRD V146 (FR-146-23): Serenity heads Today with a greeting on the open landscape.
  const onScene = todayHead === 'scene';
  const minute = useMinute(onScene);
  const [unreadComments, setUnreadComments] = useState(0);
  const [slipping, setSlipping] = useState(0);
  const [aiOn, setAiOn] = useState(false);
  const [panel, setPanel] = useState<Panel>(null);
  // BRD 131 (D-131-4): the indicator pressed, for the day it was pressed on.
  const [filtered, setFiltered] = useState<{ date: string; filter: DayFilter } | null>(null);
  const filter = filtered?.date === date ? filtered.filter : null;
  const [blocking, setBlocking] = useState<DailyPlanItem | null>(null);
  // V112 (FR-112-12): the row whose dates the window "Move dates" is moving.
  const [movingItem, setMovingItem] = useState<DailyPlanItem | null>(null);
  // V100: the item as it is when "I'm blocked" opens, for Undo.
  const beforeBlocked = useRef<ReturnType<typeof readRecord>>(Promise.resolve(null));
  const offerUndo = useStatusUndo(token);

  /** V100 (FR-100-20): "I'm blocked" also records an obstacle, so Undo archives that again; one that was already there stays. */
  async function offerBlockedUndo(item: DailyPlanItem, { obstacleId, obstacleCreated }: MarkBlockedResult) {
    const was = await beforeBlocked.current;
    const change = token ? changeBetween(item.kind, was, await readRecord(token, item.kind, item.id)) : null;
    offerUndo(tr('Marked as blocked: {title}', { title: item.title }), change, (undone) => {
      if (!undone || !token) {
        void day.load();
        return;
      }
      setHelpWith(null);
      if (!obstacleCreated) {
        void day.load();
        return;
      }
      // V106 (FR-106-20): an obstacle with a request on it stays, so the request is not lost.
      Promise.all([getObstacle(token, obstacleId), listCommunicationMessages(token, 0, 1, false, undefined, undefined, { obstacleId })])
        .then(([made, messages]) => ((made.helpers?.length ?? 0) > 0 || messages.totalElements > 0
          ? undefined : archiveObstacle(token, obstacleId)))
        .catch(() => showToast(tr('Unable to undo this.'), { kind: 'error' })).finally(() => void day.load());
    });
  }
  const [helpWith, setHelpWith] = useState<Obstacle | null>(null);
  // V71 (FR-71-14, FR-71-15): Get help for a blocked item with no obstacle yet, and Break into smaller tasks.
  const [helpTask, setHelpTask] = useState<TaskItem | null>(null);
  const [helpStep, setHelpStep] = useState<VisionStep | null>(null);
  const [breakTask, setBreakTask] = useState<TaskItem | null>(null);
  // V87 (FR-87-08): the evening reminder's link opens Close the day.
  const [closing, setClosing] = useState(() => new URLSearchParams(window.location.search).get('close') === '1');
  // V71 (FR-71-11): the late items Catch up sorts, fixed when it opens.
  const [catchingUp, setCatchingUp] = useState<DailyPlanItem[] | null>(null);
  // V55: Plan my day, Add to today, Customise Today and the hidden blocks.
  const [planning, setPlanning] = useState(false);
  const [inviteHidden, setInviteHidden] = useState(() => planInviteHidden(date));
  const [adding, setAdding] = useState(false);
  const [customising, setCustomising] = useState(false);
  const [preferences, setPreferences] = useState<TodayPreferences>(DEFAULT_PREFERENCES);
  const shows = (block: TodayBlock) => !preferences.hiddenBlocks.includes(block);

  // V15 (AH-FR-26): "Add as a habit" opens here with the habit name filled.
  const [searchParams, setSearchParams] = useSearchParams();
  const [suggestedHabit] = useState(() => (searchParams.get('habit') ?? '').slice(0, 100));
  // V71 (FR-71-06, FR-71-07): from Put my first task on Today, the task to highlight,
  // or the task to put in a Focus that is already full.
  const [highlight, setHighlight] = useState(() => searchParams.get('highlight') ?? '');
  const [focusAdd, setFocusAdd] = useState<TaskItem | null>(null);
  const [focusAddId] = useState(() => Number(searchParams.get('focusAdd')) || 0);
  const [replacing, setReplacing] = useState(false);
  useEffect(() => {
    if (!['habit', 'highlight', 'focusAdd', 'close', 'catchup'].some((name) => searchParams.get(name))) return;
    const next = new URLSearchParams(searchParams);
    next.delete('habit');
    next.delete('highlight');
    next.delete('focusAdd');
    next.delete('close');
    next.delete('catchup');
    setSearchParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!token || !focusAddId) return;
    getTask(token, focusAddId).then(setFocusAdd).catch(() => setFocusAdd(null));
  }, [token, focusAddId]);

  // FR-52-03: what the notices need, each failing soft.
  useEffect(() => {
    if (!token) return;
    listMyCoachComments(token).then((rows) => setUnreadComments(rows.filter((row) => !row.readAt).length)).catch(() => setUnreadComments(0));
    listSlippingSteps(token).then((rows) => setSlipping(rows.length)).catch(() => setSlipping(0));
    getAiStatus(token).then((status) => setAiOn(status.reason !== 'OFF')).catch(() => setAiOn(false));
    // FR-55-12: the user's own blocks; if this fails, everything shows.
    getTodayPreferences(token).then((saved) => {
      setPreferences(saved);
      rememberStartOnToday(user?.id, saved.startOnToday);
    }).catch(() => setPreferences(DEFAULT_PREFERENCES));
  }, [token, user?.id]);

  // V111 (FR-111-01): another zone can mean another day, and always another set of things done today.
  const zone = usePersonZone();
  const zoneShown = useRef(zone);
  useEffect(() => {
    if (zoneShown.current === zone) return;
    zoneShown.current = zone;
    const now = localDateIso();
    if (now === date) {
      void day.load();
      return;
    }
    setDate(now);
    setHidden(hiddenNotices(now));
    setInviteHidden(planInviteHidden(now));
  }, [zone, date, day]);

  // FR-52-17 (BR-52-14): back on the page after midnight, Today moves to the new date.
  useEffect(() => {
    const check = () => {
      if (document.visibilityState !== 'visible') return;
      const now = localDateIso();
      if (now !== date) {
        setDate(now);
        setHidden(hiddenNotices(now));
        setInviteHidden(planInviteHidden(now));
        setNewDay(true);
      }
    };
    document.addEventListener('visibilitychange', check);
    window.addEventListener('focus', check);
    return () => {
      document.removeEventListener('visibilitychange', check);
      window.removeEventListener('focus', check);
    };
  }, [date]);

  const soon = addDaysIso(date, 3);
  const followUpsDue = followUps.all.filter((row) => row.open && row.date && row.date <= soon);

  const lateItems = useMemo(() => catchUpItems(groups, date), [groups, date]);
  // V87 (FR-87-26): the return message's button opens Catch up, when there is something to sort.
  const [catchUpAsked, setCatchUpAsked] = useState(() => new URLSearchParams(window.location.search).get('catchup') === '1');
  useEffect(() => {
    if (!catchUpAsked || !plan) return;
    setCatchUpAsked(false);
    if (lateItems.length > 0) setCatchingUp(lateItems);
  }, [catchUpAsked, plan, lateItems]);
  const [nowhere, setNowhere] = useState(false);
  // V118 (FR-118-21): said at most once a week.
  const [notArriving, setNotArriving] = useState(false);
  useEffect(() => {
    if (token) getReminderDevices(token).then((answer) => {
      setNowhere(answer.nowhere);
      setNotArriving(Boolean(answer.notArriving) && !notArrivingHidden());
    }).catch(() => undefined);
  }, [token]);
  const catchUpOffered = Boolean(plan) && offerCatchUp(lateItems.length, plan?.daysSinceActivity) && !hidden.includes('catchup');

  const notices = useMemo<Notice[]>(() => {
    // V104 (FR-104-10): first, and also while the plan itself has not loaded.
    if (!plan) return alerts ? [alerts] : [];
    const all: Notice[] = alerts ? [alerts] : [];
    // V71 (FR-71-09, FR-71-10, FR-71-13): Catch up first, with Not now (until tomorrow, on this device).
    if (offerCatchUp(lateItems.length, plan.daysSinceActivity)) {
      all.push({
        id: 'catchup',
        text: tr(lateItems.length === 1 ? '1 item moved past its date. Sort it now?' : '{n} items moved past their dates. Sort them one at a time?', { n: lateItems.length }),
        actionLabel: tr('Catch up'),
        onAction: () => setCatchingUp(lateItems),
        // V99: the first plan's button is the one primary button while it shows.
        primary: !firstPlanShown,
        hideLabel: tr('Not now'),
      });
    }
    if (notArriving) {
      all.push({
        id: NOT_ARRIVING, text: tr('Your reminders do not arrive'), actionLabel: tr('See why'),
        onAction: () => navigate('/settings/account#reminders'), hideLabel: tr('Not now'),
      });
    } else if (nowhere) {
      // V87 (FR-87-23): the last device is gone and email is off.
      all.push({ id: 'nowhere', text: tr('Reminders have nowhere to go. Choose where to get them.'), actionLabel: tr('Choose'), onAction: () => navigate('/settings/account#reminders') });
    }
    if (unreadComments > 0) {
      all.push({ id: 'coach', text: tr(unreadComments === 1 ? 'Your coach wrote to you.' : 'Your coach wrote {count} new comments.', { count: unreadComments }), actionLabel: tr('Read'), onAction: () => setPanel('coach') });
    }
    if (plan.weeklyReviewDue) {
      all.push({
        id: 'weekly',
        text: plan.lastWeeklyReviewDate
          ? tr('Your weekly review is due. The last one was {date}.', { date: dayText(plan.lastWeeklyReviewDate.slice(0, 10)) })
          : tr("Your weekly review is due: steps done, blockers, and next week's priorities."),
        actionLabel: tr('Start review'),
        onAction: () => navigate('/reviews?type=WEEKLY'),
      });
    }
    if (slipping > 0) {
      all.push({ id: 'slipping', text: tr(slipping === 1 ? '1 step keeps slipping.' : '{count} steps keep slipping.', { count: slipping }), actionLabel: tr('Get ideas'), onAction: () => setPanel('slipping') });
    }
    if (plan.undatedStepCount > 0) {
      all.push({
        id: 'undated',
        text: tr(plan.undatedStepCount === 1 ? '1 step has no date, so it cannot appear here.' : '{count} steps have no date, so they cannot appear here.', { count: plan.undatedStepCount }),
        actionLabel: tr('Set dates'),
        onAction: () => navigate('/steps/undated'),
      });
    }
    const paused = plan.pausedDreamCount ?? 0;
    if (paused > 0 && showPausedLine(plan.date)) {
      all.push({ id: 'paused', text: tr(paused === 1 ? '1 dream is paused.' : '{count} dreams are paused.', { count: paused }), actionLabel: tr('See dreams'), onAction: () => navigate('/dreams') });
    }
    return all.filter((notice) => notice.keep || !hidden.includes(notice.id));
  }, [plan, unreadComments, slipping, hidden, navigate, lateItems, nowhere, notArriving, firstPlanShown, alerts]);

  const openItem = useCallback((item: Pick<DailyPlanItem, 'kind' | 'id'>) => {
    drawer.open(item.kind === 'STEP' ? 'step' : 'task', item.id);
  }, [drawer]);

  /** FR-55-04: Get help opens with the item's obstacle (BRD 39). */
  const getHelp = (item: DailyPlanItem) => {
    if (!token) return;
    const failed = () => showToast(tr('Unable to open Get help.'), { kind: 'error' });
    const obstacleId = item.details?.obstacleId;
    if (obstacleId) getObstacle(token, obstacleId).then(setHelpWith).catch(failed);
    // V71 (FR-71-15): no obstacle yet, so Get help starts from the task or step itself.
    else if (item.kind === 'TASK') getTask(token, item.id).then(setHelpTask).catch(failed);
    else getStep(token, item.id).then(setHelpStep).catch(failed);
  };
  /** V71 (FR-71-16): the Vision Map's Break into smaller tasks, for a blocked task. */
  const breakDown = (item: DailyPlanItem) => {
    if (!token || item.kind !== 'TASK') return;
    getTask(token, item.id).then(setBreakTask)
      .catch(() => showToast(tr('Unable to load this.'), { kind: 'error' }));
  };
  /** V71 (FR-71-07): replace one Focus item with the task from Put my first task on Today. */
  const replaceInFocus = async (out: DailyPlanItem) => {
    if (!focusAdd) return;
    setReplacing(true);
    try {
      await day.saveFocus([...groups.focus.filter((row) => itemKey(row) !== itemKey(out)), { kind: 'TASK', id: focusAdd.id }]);
      setHighlight(`TASK-${focusAdd.id}`);
      setFocusAdd(null);
      showToast(tr('Your focus is set.'));
    } catch {
      showToast(tr('Unable to save this.'), { kind: 'error' });
    } finally {
      setReplacing(false);
    }
  };
  /** FR-55-05: Follow up opens the partner message, or the record when there is none. */
  const followUp = (item: DailyPlanItem) => {
    const messageId = item.details?.followUpMessageId;
    if (messageId) navigate(`/communication?edit=${messageId}`);
    else openItem(item);
  };

  const rowActions = {
    onDone: day.complete,
    onStart: day.start,
    onMove: day.move,
    onMoveInDialog: day.moveInDialog,
    onPlanWeek: day.planForWeek,
    onMoveWindow: setMovingItem,
    onBlocked: (item: DailyPlanItem) => {
      setBlocking(item);
      if (token) beforeBlocked.current = readRecord(token, item.kind, item.id);
    },
    onOpen: openItem,
    onUnblock: day.unblock,
    onGetHelp: getHelp,
    onFollowUp: followUp,
    onBreakDown: breakDown,
  };
  /**
   * V86 (FR-86-14): on a phone the dream, and on Focus its why, show once as a heading
   * over that dream's rows instead of on every row.
   */
  const renderRows = (items: DailyPlanItem[], group: DayGroupName) => {
    if (!isPhone) return items.map((item) => renderRow(item, group));
    return items.flatMap((item, index) => {
      const row = renderRow(item, group);
      if (!item.dreamId || !item.dreamTitle || items[index - 1]?.dreamId === item.dreamId) return [row];
      const heading = (group === 'focus' && shows('WHY') && whyLine(item)) || item.dreamTitle;
      return [
        <li key={`dream-${item.dreamId}-${itemKey(item)}`} className="today-dream-head">
          <Link to={`/dreams/${item.dreamId}`}>{heading}</Link>
        </li>,
        row,
      ];
    });
  };
  const renderRow = (item: DailyPlanItem, group: DayGroupName) => (
    <TodayRow key={itemKey(item)} item={item} today={date} userName={user?.fullName} done={group === 'doneToday'}
      group={group} showWhy={shows('WHY')} highlighted={highlight === itemKey(item) && group !== 'doneToday'}
      busy={day.busy.has(itemKey(item))} error={day.rowErrors[itemKey(item)]} {...rowActions} />
  );

  const subtitle = dayText(date, true);
  const evening = personNow().getHours() >= EVENING_HOUR;
  const dayClosed = Boolean(plan?.dailyReviewId);
  const counts = dayCounts(groups, date, plan?.doneTodayMore);
  const inMotion = groups.focus.length + groups.stuck.length + groups.waiting.length + groups.late.length
    + groups.dueToday.length + groups.inProgress.length + groups.comingUp.length;
  const focusTotal = day.focusDone + groups.focus.length;
  const nothingDue = plan && inMotion === 0 && focusTotal === 0;
  const load = loadOf(groups);
  // FR-131-10: what the lists show. The counts and the day's load stay those of the whole day.
  const shown = filterGroups(groups, filter, date);
  const nothingShown = filter !== null && Object.values(shown).every((items) => items.length === 0);
  const pick = (next: DayFilter | null) => {
    setFiltered(next ? { date, filter: next } : null);
    if (next && isPhone) scrollToPart(document.getElementById('your-day-heading'));
  };
  const hasHighlight = (items: DailyPlanItem[]) => items.some((item) => itemKey(item) === highlight);
  const group = (name: DayGroupName) => ({ date, forceOpen: filter !== null || hasHighlight(shown[name]), count: shown[name].length });
  // FR-55-06: the invitation, on the first visit of a day, until a Focus is saved or Not today.
  const invite = plan && !plan.focusPlanned && focusTotal === 0 && !inviteHidden && inMotion > 0;

  /**
   * V69 (DC-FR-05, D-69-5): the dream's next step comes first, above the day's lists; hiding the wisdom tools keeps
   * it. On a phone it follows Focus, which stays on the first screen (V86, AC-86-05).
   */
  const dreamStep = !isNew && token
    ? <Box sx={{ mt: isPhone ? 1 : 0 }}><NextDreamStepCard token={token} reloadOn={plan} onChanged={() => void day.load()} /></Box>
    : null;

  const openDay = panel && typeof panel === 'object' ? panel.day : null;
  const hideOne = (id: string) => {
    if (id === NOT_ARRIVING) hideNotArriving();
    setHidden(hideNotice(date, id));
  };
  // BRD 131 (FR-131-07): what cannot wait stands above both columns; the rest is in the Reminders card.
  const urgent = notices.filter((notice) => URGENT_NOTICES.includes(notice.id));
  const others = notices.filter((notice) => !URGENT_NOTICES.includes(notice.id));
  const reminders = plan && token ? (
    <>
      <DailyLogTodayCard token={token} visible={shows('DAILY_LOG') && !isNew} onShown={setDailyLogShown} />
      <NoticesBlock notices={others} onHide={hideOne} title={tr('Reminders')} />
    </>
  ) : null;
  const reminderCount = others.length + (dailyLogShown ? 1 : 0);
  // V86 (FR-86-12, D-86-3): one folded line under Focus; the Daily Log stays mounted so it can say it is there.
  const reminderFold = (
    <Box className="today-reminders" sx={{ mt: 1 }}>
      {reminderCount > 0 && (
        <Button variant="text" aria-expanded={remindersOpen} aria-controls="today-reminders" onClick={() => setRemindersOpen((open) => !open)}>
          {reminderCount === 1 ? tr('1 reminder') : tr('{count} reminders', { count: reminderCount })}
        </Button>
      )}
      <Stack id="today-reminders" spacing={1} hidden={!remindersOpen || reminderCount === 0} sx={{ mt: 1 }}>{reminders}</Stack>
    </Box>
  );
  const dayExtras = plan && token ? (
    <>
      <WeekTopThree items={plan.weekTopItems ?? []} focus={plan.weekFocus} onOpen={openItem} />
      {!nothingDue && (
        <DayLoad token={token} today={date} plannedHours={load.plannedHours} unestimated={load.unestimated}
          dailyHours={plan.load?.dailyHours} comingDays={plan.comingDays} movable={[...groups.late, ...groups.dueToday]} busy={day.busy}
          onMove={day.move}
          onHoursSaved={(dailyHours) => day.setPlan((current) => (current
            ? { ...current, load: { plannedHours: load.plannedHours, unestimated: load.unestimated, dailyHours } } : current))} />
      )}
    </>
  ) : null;

  const customise = plan && !isNew ? (
    <IconButton aria-label={tr('Customise Today')} onClick={() => setCustomising(true)} sx={{ width: 44, height: 44 }}>
      <MoreHorizontal size={ICON_SIZE.nav} />
    </IconButton>
  ) : undefined;

  const closeTheDay = () => {
    // V130: the closing window lists every done item.
    if (plan?.doneTodayMore) void day.showAllDone();
    setClosing(true);
  };

  // D-131-5: one solid button at a time. Plan my day until a Focus is saved, Close the day from 17:00.
  const closeIsDue = evening && !dayClosed;
  const planPrimary = !catchUpOffered && !firstPlanShown && !closeIsDue;
  const closePrimary = closeIsDue && !catchUpOffered && !firstPlanShown;
  const groupIcon = { stuck: Ban, waiting: Hourglass, late: AlarmClock, due: CircleDashed, done: CircleCheck, focus: Star } as const;
  const iconOf = (name: keyof typeof groupIcon) => {
    const Icon = groupIcon[name];
    return <Icon size={ICON_SIZE.control} />;
  };

  return (
    <TodayLook>
    <PageSection title={t('Today')} subtitle={subtitle} head={
      <TodayHero banner={banner}
        scene={onScene ? { greeting: serenityGreeting(user?.fullName, minute.getHours()), time: formatTime(minute) } : undefined} title={t('Today')} date={subtitle} actions={onScene ? <><SceneQuickButton />{customise}</> : customise}
        counts={plan && !isNew && first.plan.state !== 'loading' ? counts : null}
        filter={filter} onFilter={pick}
        onTomorrow={() => setPanel({ day: addDaysIso(date, 1) })}
        onCloseDay={closeIsDue ? closeTheDay : undefined} />
    }>
      {day.loadError && <ErrorMessage message={day.loadError} onRetry={() => void day.load()} />}
      {(!plan || first.plan.state === 'loading') && !day.loadError && <Loading />}
      {plan && token && first.plan.state !== 'loading' && (
        <Stack spacing={2}>
          {newDay && (
            <Alert severity="info" role="status" onClose={() => setNewDay(false)}>{tr('It is a new day.')}</Alert>
          )}
          {user && <TimeZoneNotice token={token} userId={user.id} />}
          {!first.hidden && <FirstPlanBlock plan={first.plan} onHide={first.hide} />}
          <NoticesBlock notices={urgent} onHide={hideOne} testId="today-urgent" />

          {!isPhone && dreamStep}

          <div className="today-grid-frame">
          <div className="today-grid">
          <div className="today-work">
          <Card component="section" aria-labelledby="your-day-heading" data-keep-list="today">
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                <Typography id="your-day-heading" variant="h6" component="h2" sx={{ flex: 1 }}>{tr('Your day')}</Typography>
                {!isNew && <Button variant="secondary" startIcon={<Plus size={ICON_SIZE.control} />} onClick={() => setAdding(true)}>{tr('Add to today')}</Button>}
                {aiOn && !isNew && <Button variant="secondary" onClick={() => setPanel('choose')}>{tr('Help me choose')}</Button>}
              </Box>
              {focusAdd && (
                <Box sx={{ mt: 1 }}>
                  <FocusFullChoice title={focusAdd.title} focus={groups.focus} busy={replacing}
                    onReplace={(item) => void replaceInFocus(item)}
                    onKeep={() => setFocusAdd(null)} />
                </Box>
              )}
              {invite && (
                <Box data-testid="plan-invite" className="today-plan-invite">
                  <Typography variant="body2" sx={{ flex: 1, fontWeight: 600 }}>{tr('Plan your day · 1 minute')}</Typography>
                  {/* V71 (FR-71-13): while Catch up is offered it is the one primary button. */}
                  <Button variant={planPrimary ? 'primary' : 'secondary'} onClick={() => setPlanning(true)}>{tr('Plan my day')}</Button>
                  <Button variant="text" onClick={() => {
                    hidePlanInvite(date);
                    setInviteHidden(true);
                  }}>{tr('Not today')}</Button>
                </Box>
              )}
              {!isPhone && dayExtras}
              {filter && (
                <Box sx={{ mt: 1 }} role="status">
                  {nothingShown && <Typography variant="body2" sx={{ display: 'inline', mr: 1 }}>{tr('Nothing here.')}</Typography>}
                  <Button variant="text" onClick={() => pick(null)}>{tr('Show all groups')}</Button>
                </Box>
              )}
              {nothingDue && !filter ? (
                <Box sx={{ mt: 1 }} data-testid="today-empty">
                  <EmptyState>{isNew ? tr('Your tasks for the day show here once you have a plan.') : tr('Nothing is due today.')}</EmptyState>
                  {isPhone && dreamStep}
                  {isPhone && reminderFold}
                  {plan.nextDue ? (
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', mt: 1 }}>
                      <Typography variant="body2">
                        {tr('Next due: {title}, {date}.', { title: plan.nextDue.title, date: dayText(plan.nextDue.dueDate) })}
                      </Typography>
                      {plan.nextDue.status === 'NOT_STARTED' && (
                        <Button variant="secondary" onClick={() => day.startEarly(plan.nextDue!)}>{tr('Start it early')}</Button>
                      )}
                      <Link to="/vision-map">{tr('Open the plan')}</Link>
                    </Stack>
                  ) : !firstPlanShown && (
                    <Typography variant="body2" sx={{ mt: 1 }}>
                      {isNew ? <Link to={guidePath()}>{tr('Create your first dream')}</Link> : <Link to="/vision-map">{tr('Open the plan')}</Link>}
                    </Typography>
                  )}
                </Box>
              ) : (
                <>
                  {!filter && groups.late.length > MANY_LATE && !catchUpOffered && (
                    <Alert severity="info" sx={{ mt: 1 }}>
                      {tr('Lots of late items? Move the ones that can wait.')}{' '}
                      <Button variant="text" onClick={() => setCatchingUp(lateItems)}>{tr('Move dates')}</Button>
                    </Alert>
                  )}
                  <DayGroup id="today-focus" title={tr('Focus')} icon={iconOf('focus')} {...group('focus')}
                    extra={focusTotal > 0 && !filter ? (
                      <>
                        <Typography variant="caption" color="text.secondary" aria-live="polite">
                          {tr('{done} of {total} done', { done: day.focusDone, total: focusTotal })}
                        </Typography>
                        <Button variant="text" onClick={() => setPlanning(true)}>{tr('Change')}</Button>
                      </>
                    ) : undefined}>
                    {renderRows(shown.focus, 'focus')}
                  </DayGroup>
                  {!filter && focusTotal > 0 && groups.focus.length === 0 && day.focusDone === focusTotal && (
                    <Alert severity="success" sx={{ mt: 1 }} role="status">{tr('Focus done. Anything else is a bonus.')}</Alert>
                  )}
                  {isPhone && dreamStep}
                  {isPhone && reminderFold}
                  <DayGroup id="today-stuck" title={tr('Stuck')} icon={iconOf('stuck')} {...group('stuck')}>
                    {renderRows(shown.stuck, 'stuck')}
                  </DayGroup>
                  <DayGroup id="today-waiting" title={tr('Waiting on others')} icon={iconOf('waiting')} {...group('waiting')}>
                    {renderRows(shown.waiting, 'waiting')}
                  </DayGroup>
                  <DayGroup id="today-late" title={tr('Late')} icon={iconOf('late')} {...group('late')}>
                    {renderRows(shown.late, 'late')}
                  </DayGroup>
                  <DayGroup id="today-due" title={tr('Due today')} icon={iconOf('due')} {...group('dueToday')}>
                    {renderRows(shown.dueToday, 'dueToday')}
                  </DayGroup>
                  <DayGroup id="today-in-progress" title={tr('In progress')} startsClosed {...group('inProgress')}
                    label={tr(groups.inProgress.length === 1 ? '1 in progress' : '{count} in progress', { count: groups.inProgress.length })}>
                    {renderRows(shown.inProgress, 'inProgress')}
                  </DayGroup>
                  <DayGroup id="today-coming-up" title={tr('Coming up')} startsClosed {...group('comingUp')}
                    label={comingUpLabel(groups.comingUp)}>
                    {renderRows(shown.comingUp, 'comingUp')}
                  </DayGroup>
                </>
              )}
              <DayGroup id="today-done" title={tr('Done today')} icon={iconOf('done')} startsClosed {...group('doneToday')}
                count={shown.doneToday.length + (!filter || filter === 'done' ? plan.doneTodayMore ?? 0 : 0)}>
                {renderRows(shown.doneToday, 'doneToday')}
                {Boolean(plan.doneTodayMore) && (
                  <Box component="li" sx={{ listStyle: 'none' }}>
                    <Button variant="text" onClick={() => void day.showAllDone()}>{tr('Show all')}</Button>
                  </Box>
                )}
              </DayGroup>
              {/* V86 (FR-86-12): on a phone the week's top 3 and the day's hours come after the lists. */}
              {isPhone && dayExtras}
            </CardContent>
          </Card>

          {/* V106 (FR-106-17): the requests that are due, as one line. */}
          {!isNew && <DueRequestsLine token={token} />}

          {!isNew && shows('ALSO_TODAY') && <AlsoToday
            followUps={followUpsDue}
            reminders={plan.streamlineReminders ?? []}
            onOpen={(kind, id) => openItem({ kind, id })}
            onDone={async (kind, id, title) => {
              await day.completeRecord(kind, id, title);
              void followUps.reload();
            }}
          />}
          </div>

          {/* BRD 131 (FR-131-01): the practice column. Empty, it takes no space (FR-131-04). */}
          <div className="today-side">
            {!isPhone && reminders}

            {!isNew && shows('CHECK_IN') && <CheckInBlock token={token} date={date} attitude={plan.attitude}
              onSaved={(saved) => day.setPlan((current) => (current ? { ...current, attitude: saved } : current))} />}

            {((!isNew && shows('HABITS')) || suggestedHabit) && (
              <HabitsBlock token={token} date={date} habits={plan.habits} initialName={suggestedHabit} onChanged={() => void day.load()} />
            )}

            {!isNew && shows('WEEK') && <WeekStrip week={plan.week ?? []} today={date} onOpenDay={(next) => setPanel({ day: next })} />}
          </div>
          </div>
          </div>

          {!isNew && <Card component="section" aria-label={tr('Close the day')} data-testid="close-the-day">
            <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
              <Typography variant="body2" sx={{ flex: 1 }}>
                {dayClosed ? tr('Day closed.') : tr('Five short questions about today, drafted for you. Under two minutes.')}
              </Typography>
              {dayClosed && <Button variant="text" onClick={() => setPanel({ day: addDaysIso(date, 1) })}>{tr('Tomorrow')}</Button>}
              <Button variant={closePrimary ? 'primary' : 'secondary'} onClick={closeTheDay}>
                {dayClosed ? tr('Edit') : tr('Close the day')}
              </Button>
            </CardContent>
          </Card>}
        </Stack>
      )}

      {drawer.drawer}

      <Drawer anchor="right" open={panel !== null} onClose={() => setPanel(null)}
        slotProps={{ paper: { sx: { width: { xs: '100%', sm: 480 }, p: 2 } } }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
          <Typography variant="h6" component="h2" sx={{ flex: 1 }}>
            {panel === 'coach' && tr('From your coach')}
            {panel === 'slipping' && tr('Steps that keep slipping')}
            {panel === 'choose' && tr('Help me choose')}
            {openDay && (openDay === addDaysIso(date, 1) ? tr('Tomorrow') : dayText(openDay, true))}
          </Typography>
          <IconButton aria-label={tr('Close')} onClick={() => setPanel(null)}><X size={ICON_SIZE.nav} /></IconButton>
        </Box>
        {panel === 'coach' && <CoachCommentsCard token={token} />}
        {panel === 'slipping' && <SlippingStepsCard token={token} />}
        {panel === 'choose' && (
          <NextStepCard token={token} bare onPick={(kind, id) => {
            setPanel(null);
            openItem({ kind, id });
          }} />
        )}
        {openDay && token && (
          <DayPanel key={openDay} token={token} date={openDay} today={date} userName={user?.fullName} onChanged={() => void day.load()} onOpen={(item) => {
            setPanel(null);
            openItem(item);
          }} />
        )}
      </Drawer>

      {blocking && token && (
        <MarkBlockedDialog token={token} title={tr("I'm blocked")} types={BLOCKED_KINDS}
          target={{ itemType: blocking.kind, itemId: blocking.id, title: blocking.title }}
          onClose={() => setBlocking(null)}
          onSaved={(result) => {
            const item = blocking;
            setBlocking(null);
            day.markedBlocked(item);
            void offerBlockedUndo(item, result);
            // FR-52-08 (AC-52-10): Get help opens with what is missing already chosen.
            getObstacle(token, result.obstacleId).then(setHelpWith)
              .catch(() => showToast(tr('Unable to open Get help.'), { kind: 'error' }));
          }}
        />
      )}
      {(helpTask || helpStep) && token && (
        <GetHelpWindow token={token} fromTask={helpTask} fromStep={helpStep} defaultOwner={user?.fullName ?? ''}
          onClose={() => {
            setHelpTask(null);
            setHelpStep(null);
          }}
          onChanged={() => void day.load()} />
      )}
      {breakTask && token && (
        <BreakDownDialog token={token} task={breakTask} onClose={() => setBreakTask(null)}
          onSaved={() => {
            setBreakTask(null);
            void day.load();
          }} />
      )}
      {helpWith && token && (
        <GetHelpWindow token={token} obstacle={helpWith} defaultOwner={user?.fullName ?? ''}
          onClose={() => setHelpWith(null)} onChanged={() => void day.load()} />
      )}
      {movingItem && token && (
        <MoveDatesDialog token={token} today={date} target={{ kind: movingItem.kind, id: movingItem.id, title: movingItem.title }}
          initial={{ toDate: addDaysIso(date, 1) }}
          onSaved={(result) => day.movedInWindow(movingItem,
            result.items.find((row) => row.kind === movingItem.kind && row.id === movingItem.id)?.toEnd ?? null)}
          onChanged={day.load} onClose={() => setMovingItem(null)} />
      )}
      {catchingUp && token && (
        <CatchUpDialog today={date} items={catchingUp} focus={groups.focus}
          moveWindow={{ token, onChanged: day.load }}
          actions={{
            onDone: day.completeInDialog,
            onMove: day.moveInDialog,
            onSaveFocus: day.saveFocus,
            onArchive: async (item) => {
              if (item.kind === 'TASK') await archiveTask(token, item.id);
              else await archiveStep(token, item.id);
              archives.announceArchived({
                token, items: [{ kind: item.kind, id: item.id }], message: tr('Archived "{title}".', { title: item.title }), onChanged: day.load,
              });
              await day.load();
            },
            archiveQuestion: (item) => archiveQuestion(token, item.kind, item),
          }}
          onClose={() => {
            setCatchingUp(null);
            void day.load();
          }} />
      )}
      {planning && plan && (
        <PlanMyDayDialog date={date} groups={groups} yesterdayFocus={plan.yesterdayFocus ?? []} dailyHours={plan.load?.dailyHours}
          onSave={async (items) => {
            await day.saveFocus(items);
            showToast(items.length ? tr('Your focus is set.') : tr('Focus cleared.'));
          }}
          onClose={() => setPlanning(false)} />
      )}
      {adding && token && (
        <AddToTodayDialog token={token} today={date} owner={user?.fullName ?? tr('Me')}
          todayStepIds={[...groups.focus, ...groups.late, ...groups.dueToday, ...groups.inProgress]
            .map((item) => item.details?.stepId ?? (item.kind === 'STEP' ? item.id : 0)).filter(Boolean)}
          canFocus={groups.focus.length < FOCUS_LIMIT}
          onAdded={async (task, addToFocus) => {
            showToast(tr('Added to today: {title}', { title: task.title }));
            if (addToFocus) await day.saveFocus([...groups.focus, { kind: 'TASK', id: task.id }]);
            else await day.load();
          }}
          onClose={() => setAdding(false)} />
      )}
      {customising && token && (
        <CustomiseTodayDialog token={token} userId={user?.id} preferences={preferences}
          onSaved={(saved) => {
            setPreferences(saved);
            setCustomising(false);
            showToast(tr('Today is set up your way.'));
          }}
          onClose={() => setCustomising(false)} />
      )}
      {closing && token && plan && (
        <CloseDayDialog token={token} date={date} reviewId={plan.dailyReviewId}
          day={{
            done: groups.doneToday,
            late: groups.late,
            blocked: [...groups.stuck, ...groups.focus, ...groups.late, ...groups.dueToday].filter((item) => item.status === 'BLOCKED'),
            movedOrStarted: day.movedOrStarted,
            firstTomorrow: plan.nextDue && plan.nextDue.dueDate === addDaysIso(date, 1) ? plan.nextDue : null,
          }}
          onClose={() => setClosing(false)}
          onSaved={(review) => {
            setClosing(false);
            day.setPlan((current) => (current ? { ...current, dailyReviewId: review.id } : current));
            showToast(tr('Day closed. Here is tomorrow.'));
            setPanel({ day: addDaysIso(date, 1) });
          }}
        />
      )}
    </PageSection>
    </TodayLook>
  );
}
