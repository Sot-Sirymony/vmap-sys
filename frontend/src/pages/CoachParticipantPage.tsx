import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link as RouterLink, useLocation, useNavigate, useParams } from 'react-router';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CardHeader from '@mui/material/CardHeader';
import MuiButton from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { getCoachParticipant } from '../api/cohortApi';
import { ParticipantSummaryCard } from '../components/ai/CoachSummaryCards';
import { WhenAiOn } from '../components/ai/WhenAiOn';
import { CoachNextActionsCard } from '../components/coaching/CoachNextActionsCard';
import { reasonTexts, roundFrom } from '../components/coaching/coachList';
import { CommentForm, type CommentDraft } from '../components/coaching/participant/CommentForm';
import { CommentHistory } from '../components/coaching/participant/CommentHistory';
import { HelpersCard } from '../components/coaching/participant/HelpersCard';
import { JournalsCard } from '../components/coaching/participant/JournalsCard';
import { PitchCard } from '../components/coaching/participant/PitchCard';
import { PlanCard } from '../components/coaching/participant/PlanCard';
import { SituationCard } from '../components/coaching/participant/SituationCard';
import { Breadcrumbs } from '../components/common/Breadcrumbs';
import { Button } from '../components/common/Button';
import { Loading } from '../components/common/Loading';
import { CoachSharedReportsCard } from '../components/report/CoachSharedReportsCard';
import { CoachStreamlineCard } from '../components/streamline/CoachStreamlineCard';
import { StreamlineResultsCard } from '../components/streamline/StreamlineResultsCard';
import { useAuth } from '../context/AuthContext';
import { useScrollMemory } from '../hooks/useScrollMemory';
import { tr } from '../i18n/translate';
import type { CoachParticipantDetail } from '../types/vision';
import { PageSection } from './PageSection';

/** V9 (v0.1 FR-17; D-8): one participant, read-only, with the coach's comments. */
export function CoachParticipantPage() {
  const userId = Number(useParams().userId);
  // FR-104-15: a fresh view for each person, so nothing of the previous one stays or moves over.
  return <Participant key={userId} userId={userId} />;
}

const PART_NAMES: Record<string, () => string> = {
  nextActions: () => tr('next actions'),
  reports: () => tr('shared reports'),
  streamline: () => tr('Streamline reviews'),
  pitch: () => tr('pitch'),
  helpers: () => tr('helpers'),
  comments: () => tr('comments'),
};

function Participant({ userId }: Readonly<{ userId: number }>) {
  const { token } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  useScrollMemory();
  const [detail, setDetail] = useState<CoachParticipantDetail | null>(null);
  const [failed, setFailed] = useState(false);
  const [draft, setDraft] = useState<CommentDraft>({ target: 'GENERAL', body: '' });
  const [emptyParts, setEmptyParts] = useState<string[]>([]);
  const commentBox = useRef<HTMLTextAreaElement>(null);
  const round = roundFrom(location.state);

  // FR-104-16: only the page the coach opened is asked for, once, so the security log stays true.
  const load = useCallback(() => {
    if (!token) {
      return;
    }
    setFailed(false);
    getCoachParticipant(token, userId).then(setDetail).catch(() => setFailed(true));
  }, [token, userId]);

  useEffect(load, [load]);

  const onPart = useCallback((name: string, empty: boolean) => {
    setEmptyParts((current) => {
      if (current.includes(name) === empty) return current;
      return empty ? [...current, name] : current.filter((part) => part !== name);
    });
  }, []);

  function comment(target: string) {
    setDraft((current) => ({ ...current, target }));
    commentBox.current?.scrollIntoView?.({ block: 'center' });
    commentBox.current?.focus();
  }

  const name = detail?.summary.fullName ?? tr('Participant');
  const reasons = detail ? reasonTexts(detail.summary) : [];
  const index = round ? round.ids.indexOf(userId) : -1;
  const linkState = useMemo(
    () => ({ ...(location.state as object | null), fromParticipant: true, participantName: detail?.summary.fullName }),
    [location.state, detail?.summary.fullName],
  );

  const nothingYet = [
    ...emptyParts,
    ...(detail && !detail.pitch ? ['pitch'] : []),
    ...(detail && (detail.helpers ?? []).length === 0 ? ['helpers'] : []),
    ...(detail && detail.comments.length === 0 ? ['comments'] : []),
  ].filter((part) => PART_NAMES[part]).map((part) => PART_NAMES[part]());

  function step(to: number) {
    void navigate(`/coach/participants/${round!.ids[to]}`, { replace: true, state: location.state });
    window.scrollTo(0, 0);
  }

  const around = round && index >= 0 ? (
    <Box component="nav" aria-label={tr('Participants in this list')} sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
      <Button variant="secondary" disabled={index === 0} onClick={() => step(index - 1)}>{tr('Previous')}</Button>
      <Typography variant="body2" role="status">{tr('{place} of {total}', { place: index + 1, total: round.ids.length })}</Typography>
      <Button variant="secondary" disabled={index === round.ids.length - 1} onClick={() => step(index + 1)}>{tr('Next')}</Button>
    </Box>
  ) : undefined;

  const allParticipants = (
    <MuiButton component={RouterLink} to={`/coach${round?.search ?? ''}`} state={{ listSearch: round?.words }}
      variant="outlined" color="secondary" size="small">{tr('All participants')}</MuiButton>
  );

  return (
    <PageSection title={name} subtitle={detail ? `${detail.summary.cohortName} · ${detail.summary.email}` : tr('Read-only view for their coach')}
      actions={<>{around}{allParticipants}</>}>
      <Breadcrumbs crumbs={[{ label: tr('Coaching'), to: '/coach' }, { label: name }]} />
      {/* FR-104-24: one text for every cause; it never tells whether the person exists. */}
      {failed && (
        <Alert severity="error" action={<Button variant="text" onClick={load}>{tr('Try again')}</Button>}>
          {tr('This participant cannot be opened.')}
        </Alert>
      )}
      {!detail && !failed && <Loading />}
      {detail && token && (
        <Stack spacing={2}>
          <Card component="section" aria-label={tr('Write a comment')}>
            <CardHeader title={tr('Write a comment')} />
            <CardContent sx={{ pt: 0 }}>
              <Stack spacing={1.5}>
                {reasons.length > 0 && (
                  <Alert severity="warning">
                    {reasons.map((reason) => <Typography key={reason} variant="body2">{reason}</Typography>)}
                  </Alert>
                )}
                <CommentForm detail={detail} token={token} userId={userId} draft={draft} onDraft={setDraft} inputRef={commentBox}
                  onSent={(sent) => setDetail((current) => current && { ...current, comments: [sent, ...current.comments] })} />
              </Stack>
            </CardContent>
          </Card>
          <PlanCard detail={detail} onComment={comment} />
          {detail.situationShared && <SituationCard token={token} userId={userId} />}
          <CoachNextActionsCard token={token} participantId={userId} onPart={onPart} />
          <WhenAiOn token={token}>
            <ParticipantSummaryCard token={token} userId={userId} aiConsent={detail.summary.aiConsent} />
          </WhenAiOn>
          <CoachSharedReportsCard token={token} userId={userId} onPart={onPart} linkState={linkState} />
          <CoachStreamlineCard token={token} userId={userId} onPart={onPart} linkState={linkState} />
          {/* V45 (FR-45-04): what their reviews achieved, read-only. */}
          <StreamlineResultsCard token={token} participantId={userId} />
          {detail.pitch && (
            <PitchCard pitch={detail.pitch} token={token} userId={userId}
              onRated={(pitch) => setDetail((current) => current && { ...current, pitch })} />
          )}
          {(detail.helpers ?? []).length > 0 && <HelpersCard helpers={detail.helpers!} />}
          <Card component="section" aria-label={tr('Objectives')}>
            <CardHeader title={tr('Objectives')} />
            <CardContent sx={{ pt: 0 }}>
              <Stack spacing={0.5}>
                {detail.summary.metrics.metrics.map((metric) => (
                  <Typography key={metric.id} variant="body2">
                    {metric.met ? '✓ ' : '○ '}{tr(metric.label)}: {tr(metric.value)}
                  </Typography>
                ))}
              </Stack>
            </CardContent>
          </Card>
          <JournalsCard detail={detail} />
          {detail.comments.length > 0 && <CommentHistory comments={detail.comments} />}
          {nothingYet.length > 0 && (
            <Typography variant="body2" color="text.secondary">{tr('Nothing yet: {parts}', { parts: nothingYet.join(', ') })}</Typography>
          )}
        </Stack>
      )}
    </PageSection>
  );
}
