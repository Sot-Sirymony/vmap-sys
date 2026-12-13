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
import { X } from 'lucide-react';
import { getAiStatus } from '../api/aiApi';
import { listSlippingSteps } from '../api/aiPlanApi';
import { listMyCoachComments } from '../api/cohortApi';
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
import { AlsoToday } from '../components/today/AlsoToday';
import { CheckInBlock } from '../components/today/CheckInBlock';
import { CloseDayDialog } from '../components/today/CloseDayDialog';
import { DayGroup } from '../components/today/DayGroup';
import { DaySummary } from '../components/today/DaySummary';
import { HabitsBlock } from '../components/today/HabitsBlock';
import { NoticesBlock, type Notice } from '../components/today/NoticesBlock';
import { TodayRow } from '../components/today/TodayRow';
import { TomorrowPanel } from '../components/today/TomorrowPanel';
import { addDaysIso, dayText, EVENING_HOUR, hiddenNotices, hideNotice, itemKey } from '../components/today/todayModel';
import { useTodayDay } from '../components/today/useTodayDay';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useFollowUps } from '../hooks/useFollowUps';
import { tr } from '../i18n/translate';
import { useI18n } from '../i18n/I18nContext';
import type { DailyPlanItem, Obstacle, ObstacleType } from '../types/vision';
import { localDateIso } from '../utils/localDate';
import { PageSection } from './PageSection';

/** FR-52-08: what can be missing when I'm blocked. */
const BLOCKED_KINDS: ObstacleType[] = ['KNOWLEDGE', 'SKILL', 'TIME', 'MONEY', 'DECISION', 'PARTNER', 'MOTIVATION'];
/** FR-52-20: past this many late items, suggest moving the ones that can wait. */
const MANY_LATE = 5;

type Panel = 'coach' | 'slipping' | 'choose' | 'tomorrow' | null;

/**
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
  }, [token]);

  // FR-52-17 (BR-52-14): back on the page after midnight, Today moves to the new date.
  useEffect(() => {
    const check = () => {
      if (document.visibilityState !== 'visible') return;
      const now = localDateIso();
      if (now !== date) {
        setDate(now);
        setHidden(hiddenNotices(now));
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

  const rowActions = {
    onDone: day.complete,
    onStart: day.start,
    onMove: day.move,
    onBlocked: (item: DailyPlanItem) => setBlocking(item),
    onOpen: openItem,
  };
  const renderRow = (item: DailyPlanItem, done = false) => (
    <TodayRow key={itemKey(item)} item={item} today={date} userName={user?.fullName} done={done}
      busy={day.busy.has(itemKey(item))} error={day.rowErrors[itemKey(item)]} {...rowActions} />
  );

  const subtitle = dayText(date, true);
  const evening = new Date().getHours() >= EVENING_HOUR;
  const dayClosed = Boolean(plan?.dailyReviewId);
  const nothingDue = plan && groups.late.length === 0 && groups.dueToday.length === 0;

  return (
    <PageSection title={t('Today')} subtitle={subtitle}>
      {day.loadError && <ErrorMessage message={day.loadError} onRetry={() => void day.load()} />}
      {!plan && !day.loadError && <Loading />}
      {plan && token && (
        <Stack spacing={2}>
          {newDay && (
            <Alert severity="info" role="status" onClose={() => setNewDay(false)}>{tr('It is a new day.')}</Alert>
          )}
          <Box>
            <DaySummary toDo={groups.dueToday.length} late={groups.late.length} done={groups.doneToday.length} />
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 0.5 }}>
              <Button variant="text" onClick={() => setPanel('tomorrow')}>{tr('Tomorrow')}</Button>
              {evening && !dayClosed && <Button variant="text" onClick={() => setClosing(true)}>{tr('Close the day')}</Button>}
            </Box>
          </Box>

          <NoticesBlock notices={notices} onHide={(id) => setHidden(hideNotice(date, id))} />

          <Card component="section" aria-labelledby="your-day-heading">
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                <Typography id="your-day-heading" variant="h6" component="h2" sx={{ flex: 1 }}>{tr('Your day')}</Typography>
                {aiOn && <Button variant="secondary" onClick={() => setPanel('choose')}>{tr('Help me choose')}</Button>}
              </Box>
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
                  <DayGroup id="today-late" title={tr('Late')} count={groups.late.length}>
                    {groups.late.map((item) => renderRow(item))}
                  </DayGroup>
                  <DayGroup id="today-due" title={tr('Due today')} count={groups.dueToday.length}>
                    {groups.dueToday.map((item) => renderRow(item))}
                  </DayGroup>
                </>
              )}
              <DayGroup id="today-done" title={tr('Done today')} count={groups.doneToday.length} collapsible>
                {groups.doneToday.map((item) => renderRow(item, true))}
              </DayGroup>
            </CardContent>
          </Card>

          <AlsoToday
            followUps={followUpsDue}
            reminders={plan.streamlineReminders ?? []}
            onOpen={(kind, id) => openItem({ kind, id })}
            onDone={async (kind, id, title) => {
              await day.completeRecord(kind, id, title);
              void followUps.reload();
            }}
          />

          <CheckInBlock token={token} date={date} attitude={plan.attitude}
            onSaved={(saved) => day.setPlan((current) => (current ? { ...current, attitude: saved } : current))} />

          <HabitsBlock token={token} date={date} habits={plan.habits} initialName={suggestedHabit} onChanged={() => void day.load()} />

          <Card component="section" aria-label={tr('Close the day')} data-testid="close-the-day">
            <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
              <Typography variant="body2" sx={{ flex: 1 }}>
                {dayClosed ? tr('Day closed.') : tr('Five short questions about today, drafted for you. Under two minutes.')}
              </Typography>
              {dayClosed && <Button variant="text" onClick={() => setPanel('tomorrow')}>{tr('Tomorrow')}</Button>}
              <Button variant={dayClosed ? 'secondary' : 'primary'} onClick={() => setClosing(true)}>
                {dayClosed ? tr('Edit') : tr('Close the day')}
              </Button>
            </CardContent>
          </Card>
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
      {closing && token && plan && (
        <CloseDayDialog token={token} date={date} reviewId={plan.dailyReviewId}
          day={{
            done: groups.doneToday,
            late: groups.late,
            blocked: [...groups.late, ...groups.dueToday].filter((item) => item.status === 'BLOCKED'),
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
