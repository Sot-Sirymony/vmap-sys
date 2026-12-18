import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { MoreHorizontal, Plus, X } from 'lucide-react';
import { getAiStatus } from '../api/aiApi';
import { listSlippingSteps } from '../api/aiPlanApi';
import { listMyCoachComments } from '../api/cohortApi';
import { getTodayPreferences } from '../api/dailyPlanApi';
import { getObstacle } from '../api/obstacleApi';
import { Button } from '../components/common/Button';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { Loading } from '../components/common/Loading';
import { CoachCommentsCard } from '../components/common/CoachCommentsCard';
import { NextStepCard } from '../components/ai/NextStepCard';
import { SlippingStepsCard } from '../components/ai/SlippingStepsCard';
import { MarkBlockedDialog } from '../components/ai/MarkBlockedDialog';
import { GetHelpDialog } from '../components/obstacles/GetHelpDialog';
import { usePlanRecordDrawer } from '../components/record-detail/usePlanRecordDrawer';
import { AddToTodayDialog } from '../components/today/AddToTodayDialog';
import { AlsoToday } from '../components/today/AlsoToday';
import { CheckInBlock } from '../components/today/CheckInBlock';
import { CloseDayDialog } from '../components/today/CloseDayDialog';
import { CustomiseTodayDialog, rememberStartOnToday } from '../components/today/CustomiseTodayDialog';
import { DayLoad } from '../components/today/DayLoad';
import { DayGroup } from '../components/today/DayGroup';
import { DaySummary } from '../components/today/DaySummary';
import { HabitsBlock } from '../components/today/HabitsBlock';
import { NeedsYouLine } from '../components/today/NeedsYouLine';
import { NextStepPanel } from '../components/today/NextStepPanel';
import { DreamProgressLine } from '../components/today/DreamProgressLine';
import { NoticesBlock, type Notice } from '../components/today/NoticesBlock';
import { FOCUS_LIMIT, PlanMyDayDialog } from '../components/today/PlanMyDayDialog';
import { DailyLogTodayCard } from '../components/growth/DailyLogTodayCard';
import { TodayRow } from '../components/today/TodayRow';
import { TomorrowPanel } from '../components/today/TomorrowPanel';
import {
  addDaysIso, dayCounts, dayText, EVENING_HOUR, hiddenNotices, hideNotice, hidePlanInvite, itemKey, loadOf, planInviteHidden, splitDay,
  type DayGroupName,
} from '../components/today/todayModel';
import { WeekStrip } from '../components/today/WeekStrip';
import { useTodayDay } from '../components/today/useTodayDay';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useFollowUps } from '../hooks/useFollowUps';
import { tr } from '../i18n/translate';
import { useI18n } from '../i18n/I18nContext';
import type { DailyPlanItem, Obstacle, ObstacleType, TodayBlock, TodayPreferences } from '../types/vision';
import { localDateIso } from '../utils/localDate';
import { PageSection } from './PageSection';

/** FR-52-08: what can be missing when I'm blocked. */
const BLOCKED_KINDS: ObstacleType[] = ['KNOWLEDGE', 'SKILL', 'TIME', 'MONEY', 'DECISION', 'PARTNER', 'MOTIVATION'];
/** FR-52-20: past this many late items, suggest moving the ones that can wait. */
const MANY_LATE = 5;

type Panel = 'coach' | 'slipping' | 'choose' | 'tomorrow' | null;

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
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [date, setDate] = useState(() => localDateIso());
  const [newDay, setNewDay] = useState(false);
  const day = useTodayDay(token, date);
  const { plan, groups } = day;
  const followUps = useFollowUps(token);
  const drawer = usePlanRecordDrawer(() => void day.load());
  const [hidden, setHidden] = useState<string[]>(() => hiddenNotices(date));
  const [unreadComments, setUnreadComments] = useState(0);
  const [slipping, setSlipping] = useState(0);
  const [aiOn, setAiOn] = useState(false);
  const [panel, setPanel] = useState<Panel>(null);
  const [blocking, setBlocking] = useState<DailyPlanItem | null>(null);
  const [helpWith, setHelpWith] = useState<Obstacle | null>(null);
  const [closing, setClosing] = useState(false);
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
  useEffect(() => {
    if (!searchParams.get('habit')) return;
    const next = new URLSearchParams(searchParams);
    next.delete('habit');
    setSearchParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

  const notices = useMemo<Notice[]>(() => {
    if (!plan) return [];
    const all: Notice[] = [];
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
        onAction: () => navigate('/reviews'),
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
    return all.filter((notice) => !hidden.includes(notice.id));
  }, [plan, unreadComments, slipping, hidden, navigate]);

  const openItem = useCallback((item: Pick<DailyPlanItem, 'kind' | 'id'>) => {
    drawer.open(item.kind === 'STEP' ? 'step' : 'task', item.id);
  }, [drawer]);

  /** FR-55-04: Get help opens with the item's obstacle (BRD 39). */
  const getHelp = (item: DailyPlanItem) => {
    const obstacleId = item.details?.obstacleId;
    if (!token || !obstacleId) return;
    getObstacle(token, obstacleId).then(setHelpWith)
      .catch(() => showToast(tr('Unable to open Get help.'), { kind: 'error' }));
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
    onBlocked: (item: DailyPlanItem) => setBlocking(item),
    onOpen: openItem,
    onUnblock: day.unblock,
    onGetHelp: getHelp,
    onFollowUp: followUp,
  };
  const renderRow = (item: DailyPlanItem, group: DayGroupName) => (
    <TodayRow key={itemKey(item)} item={item} today={date} userName={user?.fullName} done={group === 'doneToday'}
      group={group} showWhy={shows('WHY')}
      busy={day.busy.has(itemKey(item))} error={day.rowErrors[itemKey(item)]} {...rowActions} />
  );

  const subtitle = dayText(date, true);
  const evening = new Date().getHours() >= EVENING_HOUR;
  const dayClosed = Boolean(plan?.dailyReviewId);
  const counts = dayCounts(groups, date);
  const inMotion = groups.focus.length + groups.stuck.length + groups.waiting.length + groups.late.length
    + groups.dueToday.length + groups.inProgress.length + groups.comingUp.length;
  const focusTotal = day.focusDone + groups.focus.length;
  const nothingDue = plan && inMotion === 0 && focusTotal === 0;
  const load = loadOf(groups);
  // FR-55-06: the invitation, on the first visit of a day, until a Focus is saved or Not today.
  const invite = plan && !plan.focusPlanned && focusTotal === 0 && !inviteHidden && inMotion > 0;
  // V71 (D-71-2): the one next step, and the rest of the day without it (FR-71-06).
  const { next, rest, later } = splitDay(groups);
  // FR-71-03: "I'm stuck on this" opens Get help for a known obstacle, otherwise asks what is missing first.
  const stuck = (item: DailyPlanItem) => (item.details?.obstacleId ? getHelp(item) : setBlocking(item));

  return (
    <PageSection title={t('Today')} subtitle={subtitle} actions={plan ? (
      <IconButton aria-label={tr('Customise Today')} onClick={() => setCustomising(true)} sx={{ width: 44, height: 44 }}>
        <MoreHorizontal size={18} />
      </IconButton>
    ) : undefined}>
      {day.loadError && <ErrorMessage message={day.loadError} onRetry={() => void day.load()} />}
      {!plan && !day.loadError && <Loading />}
      {plan && token && (
        <Stack spacing={3}>
          {newDay && (
            <Alert severity="info" role="status" onClose={() => setNewDay(false)}>{tr('It is a new day.')}</Alert>
          )}
          {/* FR-71-07: the summary and every secondary action, in one quiet row under the title. */}
          <Box>
            <DaySummary toDo={counts.toDo} late={counts.late} done={counts.done} stuck={counts.stuck} waiting={counts.waiting} />
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center', mt: 0.5 }}>
              <Button variant="secondary" startIcon={<Plus size={16} />} onClick={() => setAdding(true)}>{tr('Add to today')}</Button>
              {invite && (
                <Box data-testid="plan-invite" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, flexWrap: 'wrap' }}>
                  <Typography component="span" variant="body2" sx={{ fontWeight: 600, ml: 1 }}>{tr('Plan your day · 1 minute')}</Typography>
                  <Button variant="secondary" onClick={() => setPlanning(true)}>{tr('Plan my day')}</Button>
                  <Button variant="text" onClick={() => {
                    hidePlanInvite(date);
                    setInviteHidden(true);
                  }}>{tr('Not today')}</Button>
                </Box>
              )}
              {aiOn && <Button variant="text" onClick={() => setPanel('choose')}>{tr('Help me choose')}</Button>}
              <Button variant="text" onClick={() => setPanel('tomorrow')}>{tr('Tomorrow')}</Button>
              {evening && !dayClosed && <Button variant="text" onClick={() => setClosing(true)}>{tr('Close the day')}</Button>}
            </Box>
          </Box>

          {/* FR-71-01 to FR-71-04: the one next step. */}
          {next && (
            <NextStepPanel item={next.item} today={date} busy={day.busy.has(itemKey(next.item))} error={day.rowErrors[itemKey(next.item)]} showWhy={shows('WHY')}
              onStart={day.start} onOpen={openItem} onDone={day.complete} onStuck={stuck} />
          )}
          {!next && !nothingDue && (
            <Typography variant="body2" data-testid="nothing-to-start">{tr('Nothing to start right now. See what needs you below.')}</Typography>
          )}

          {/* FR-71-05: one Needs you line; Review them opens the notices, Stuck and Waiting on others. */}
          <NeedsYouLine stuck={groups.stuck.length} waiting={groups.waiting.length} notices={notices.length}>
            <NoticesBlock notices={notices} onHide={(id) => setHidden(hideNotice(date, id))} />
            <DayGroup id="today-stuck" title={tr('Stuck')} count={groups.stuck.length}>
              {groups.stuck.map((item) => renderRow(item, 'stuck'))}
            </DayGroup>
            <DayGroup id="today-waiting" title={tr('Waiting on others')} count={groups.waiting.length}>
              {groups.waiting.map((item) => renderRow(item, 'waiting'))}
            </DayGroup>
          </NeedsYouLine>

          <Box component="section" aria-labelledby="then-heading">
              {!nothingDue && (later > 0 || groups.doneToday.length > 0) && (
                <Typography id="then-heading" variant="h6" component="h2">{tr('Then')}</Typography>
              )}
              {nothingDue ? (
                <Box sx={{ mt: 1 }} data-testid="today-empty">
                  <EmptyState>{tr('Nothing is due today.')}</EmptyState>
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
                  ) : (
                    <Typography variant="body2" sx={{ mt: 1 }}>
                      <Link to="/dreams">{tr('Create your first dream')}</Link>
                    </Typography>
                  )}
                </Box>
              ) : (
                <>
                  {groups.late.length > MANY_LATE && (
                    <Alert severity="info" sx={{ mt: 1 }}>
                      {tr('Lots of late items? Move the ones that can wait.')} <Link to="/vision-map/timeline">{tr('Move dates')}</Link>
                    </Alert>
                  )}
                  {/* FR-71-06: the rest of the day, without the next step. */}
                  <DayGroup id="today-focus" title={tr('Focus')} count={rest.focus.length}
                    extra={focusTotal > 0 ? (
                      <>
                        <Typography variant="caption" color="text.secondary" aria-live="polite">
                          {tr('{done} of {total} done', { done: day.focusDone, total: focusTotal })}
                        </Typography>
                        <Button variant="text" onClick={() => setPlanning(true)}>{tr('Change')}</Button>
                      </>
                    ) : undefined}>
                    {rest.focus.map((item) => renderRow(item, 'focus'))}
                  </DayGroup>
                  {focusTotal > 0 && groups.focus.length === 0 && day.focusDone === focusTotal && (
                    <Alert severity="success" sx={{ mt: 1 }} role="status">{tr('Focus done. Anything else is a bonus.')}</Alert>
                  )}
                  <DayGroup id="today-late" title={tr('Late')} count={rest.late.length}>
                    {rest.late.map((item) => renderRow(item, 'late'))}
                  </DayGroup>
                  <DayGroup id="today-due" title={tr('Due today')} count={rest.dueToday.length}>
                    {rest.dueToday.map((item) => renderRow(item, 'dueToday'))}
                  </DayGroup>
                  <DayGroup id="today-in-progress" title={tr('In progress')} count={rest.inProgress.length} collapsible
                    label={tr(rest.inProgress.length === 1 ? '1 in progress' : '{count} in progress', { count: rest.inProgress.length })}>
                    {rest.inProgress.map((item) => renderRow(item, 'inProgress'))}
                  </DayGroup>
                  <DayGroup id="today-coming-up" title={tr('Coming up')} count={groups.comingUp.length} collapsible
                    label={tr('{count} coming up this week', { count: groups.comingUp.length })}>
                    {groups.comingUp.map((item) => renderRow(item, 'comingUp'))}
                  </DayGroup>
                </>
              )}
              <DayGroup id="today-done" title={tr('Done today')} count={groups.doneToday.length} collapsible>
                {groups.doneToday.map((item) => renderRow(item, 'doneToday'))}
              </DayGroup>
          </Box>

          {/* FR-71-08: the day's load and the daily log sit below the list. */}
          {!nothingDue && (
            <DayLoad token={token} today={date} plannedHours={load.plannedHours} unestimated={load.unestimated}
              dailyHours={plan.load?.dailyHours} movable={[...groups.late, ...groups.dueToday]} busy={day.busy}
              onMove={day.move}
              onHoursSaved={(dailyHours) => day.setPlan((current) => (current
                ? { ...current, load: { plannedHours: load.plannedHours, unestimated: load.unestimated, dailyHours } } : current))} />
          )}
          <DailyLogTodayCard token={token} />

          {shows('ALSO_TODAY') && <AlsoToday
            followUps={followUpsDue}
            reminders={plan.streamlineReminders ?? []}
            onOpen={(kind, id) => openItem({ kind, id })}
            onDone={async (kind, id, title) => {
              await day.completeRecord(kind, id, title);
              void followUps.reload();
            }}
          />}

          {shows('CHECK_IN') && <CheckInBlock token={token} date={date} attitude={plan.attitude}
            onSaved={(saved) => day.setPlan((current) => (current ? { ...current, attitude: saved } : current))} />}

          {(shows('HABITS') || suggestedHabit) && (
            <HabitsBlock token={token} date={date} habits={plan.habits} initialName={suggestedHabit} onChanged={() => void day.load()} />
          )}

          {shows('WEEK') && <WeekStrip week={plan.week ?? []} today={date} />}

          <Card component="section" aria-label={tr('Close the day')} data-testid="close-the-day">
            <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
              <Typography variant="body2" sx={{ flex: 1 }}>
                {dayClosed ? tr('Day closed.') : tr('Five short questions about today, drafted for you. Under two minutes.')}
              </Typography>
              {dayClosed && <Button variant="text" onClick={() => setPanel('tomorrow')}>{tr('Tomorrow')}</Button>}
              <Button variant="secondary" onClick={() => setClosing(true)}>
                {dayClosed ? tr('Edit') : tr('Close the day')}
              </Button>
            </CardContent>
          </Card>

          <DreamProgressLine token={token} />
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
            {panel === 'tomorrow' && tr('Tomorrow')}
          </Typography>
          <IconButton aria-label={tr('Close')} onClick={() => setPanel(null)}><X size={18} /></IconButton>
        </Box>
        {panel === 'coach' && <CoachCommentsCard token={token} />}
        {panel === 'slipping' && <SlippingStepsCard token={token} />}
        {panel === 'choose' && (
          <NextStepCard token={token} bare onPick={(kind, id) => {
            setPanel(null);
            openItem({ kind, id });
          }} />
        )}
        {panel === 'tomorrow' && token && (
          <TomorrowPanel token={token} today={date} userName={user?.fullName} onOpen={(item) => {
            setPanel(null);
            openItem(item);
          }} />
        )}
      </Drawer>

      {blocking && token && (
        <MarkBlockedDialog token={token} title="I'm blocked" types={BLOCKED_KINDS}
          target={{ itemType: blocking.kind, itemId: blocking.id, title: blocking.title }}
          onClose={() => setBlocking(null)}
          onSaved={(result) => {
            const item = blocking;
            setBlocking(null);
            day.markedBlocked(item);
            showToast(tr('Marked as blocked: {title}', { title: item.title }));
            // FR-52-08 (AC-52-10): Get help opens with what is missing already chosen.
            getObstacle(token, result.obstacleId).then(setHelpWith)
              .catch(() => showToast(tr('Unable to open Get help.'), { kind: 'error' }));
          }}
        />
      )}
      {helpWith && token && (
        <GetHelpDialog token={token} obstacle={helpWith} defaultOwner={user?.fullName ?? ''}
          onClose={() => setHelpWith(null)} onChanged={() => void day.load()} />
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
            setPanel('tomorrow');
          }}
        />
      )}
    </PageSection>
  );
}
