import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link as RouterLink, useLocation } from 'react-router';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { listCoachParticipants } from '../api/cohortApi';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { ListToolbar } from '../components/common/ListToolbar';
import { Loading } from '../components/common/Loading';
import {
  activityText, filterParticipants, groupParticipants, lastWroteText, REASON_OPTIONS, reasonTexts, type CoachRound,
} from '../components/coaching/coachList';
import { useAuth } from '../context/AuthContext';
import { useListAddress } from '../hooks/useListAddress';
import { tr } from '../i18n/translate';
import type { CoachParticipant } from '../types/vision';
import { SafetyAlertsCard } from '../components/common/SafetyAlertsCard';
import { CohortSummaryLine } from '../components/ai/CoachSummaryCards';
import { WhenAiOn } from '../components/ai/WhenAiOn';
import { PageSection } from './PageSection';
import { can } from '../utils/permissions';
import { idOf, oneOf } from '../utils/listFilters';

/** V9 (v0.1 FR-16, FR-17): the participants of the cohorts this coach leads. V104: who needs the coach comes first. */
export function CoachPage() {
  const { token, user } = useAuth();
  const isCoach = can(user, 'COACH_COHORTS');
  const [participants, setParticipants] = useState<CoachParticipant[] | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    if (!token || !isCoach) {
      return;
    }
    setError('');
    listCoachParticipants(token)
      .then(setParticipants)
      .catch((loadError: unknown) => setError(loadError instanceof Error ? tr(loadError.message) : tr('Unable to load your participants.')));
  }, [token, isCoach]);

  useEffect(load, [load]);

  const cohorts = useMemo(() => {
    const byId = new Map((participants ?? []).map((participant) => [participant.cohortId, participant.cohortName]));
    return [...byId.entries()].map(([id, name]) => ({ id, name }));
  }, [participants]);

  const list = useListAddress({ cohort: idOf(cohorts), reason: oneOf(REASON_OPTIONS().map((option) => option.value)) }, { privateSearch: true });
  const shown = filterParticipants(participants ?? [], { search: list.search, cohort: list.filters.cohort, reason: list.filters.reason });
  const { needsYou, everyoneElse } = groupParticipants(shown);
  const location = useLocation();
  const round: CoachRound = {
    ids: [...needsYou, ...everyoneElse].map((participant) => participant.userId),
    // So that "All participants" opens the list as it was.
    search: location.search,
    words: list.search,
  };

  if (!isCoach) {
    return (
      <PageSection title={tr('Coaching')} subtitle={tr('Your cohort at a glance')}>
        <Alert severity="info">{tr('Only a coach can open the coach workspace.')}</Alert>
      </PageSection>
    );
  }

  return (
    <PageSection title={tr('Coaching')} subtitle={tr('Who needs you first')}>
      <Stack spacing={2}>
        <SafetyAlertsCard token={token} />
        {error && <ErrorMessage message={tr('Your participants could not be loaded. {reason}', { reason: error })} tryAgain onRetry={load} />}
        {!participants && !error && <Loading />}
        {participants && participants.length === 0 && (
          <EmptyState>{tr('No participants yet. Ask an administrator to make you the coach of a cohort, then share its join code.')}</EmptyState>
        )}
        {participants && participants.length > 0 && (
          <>
            <ListToolbar list={list} entityLabel="participants" results={shown.length}
              filters={[
                { key: 'cohort', kind: 'choice', label: tr('Cohort'), options: cohorts.map((cohort) => ({ value: String(cohort.id), label: cohort.name })) },
                { key: 'reason', kind: 'choice', label: tr('Reason'), options: REASON_OPTIONS() },
              ]} />
            {shown.length === 0 && <EmptyState>{tr('No participants match these filters.')}</EmptyState>}
            {needsYou.length > 0 && (
              <Group title={tr('Needs you: {count} of {total}', { count: needsYou.length, total: shown.length })} people={needsYou} round={round} />
            )}
            {token && (
              <WhenAiOn token={token}>
                <Stack spacing={1}>
                  {cohorts.map((cohort) => <CohortSummaryLine key={cohort.id} token={token} cohortId={cohort.id} cohortName={cohort.name} />)}
                </Stack>
              </WhenAiOn>
            )}
            {everyoneElse.length > 0 && <Group title={tr('Everyone else')} people={everyoneElse} round={round} />}
          </>
        )}
      </Stack>
    </PageSection>
  );
}

function Group({ title, people, round }: Readonly<{ title: string; people: CoachParticipant[]; round: CoachRound }>) {
  return (
    <Box component="section" aria-label={title}>
      <Typography variant="h2" sx={{ mb: 1 }}>{title}</Typography>
      <Card variant="outlined">
        <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
          {people.map((participant) => <Row key={participant.userId} participant={participant} round={round} />)}
        </Box>
      </Card>
    </Box>
  );
}

/** FR-104-03: one compact row: name, cohort, every reason in words, last activity, and when the coach last wrote. */
function Row({ participant, round }: Readonly<{ participant: CoachParticipant; round: CoachRound }>) {
  const reasons = reasonTexts(participant);
  return (
    <Box component="li" sx={{ borderBottom: 1, borderColor: 'divider', '&:last-child': { borderBottom: 0 } }}>
      <CardContent sx={{ py: 1.25, '&:last-child': { pb: 1.25 } }}>
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
          <Link component={RouterLink} to={`/coach/participants/${participant.userId}`} state={{ round }} sx={{ fontWeight: 600, display: 'inline-flex', alignItems: 'center', minHeight: { xs: 44, sm: 0 } }}>
            {participant.fullName}
          </Link>
          <Typography variant="caption" color="text.secondary">{participant.cohortName}</Typography>
          {reasons.length > 0 && <Chip size="small" color="warning" variant="outlined" label={tr('Needs you')} />}
        </Box>
        {reasons.length > 0 && <Typography variant="body2">{reasons.join(' · ')}</Typography>}
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
          {[activityText(participant), lastWroteText(participant)].filter(Boolean).join(' · ')}
        </Typography>
      </CardContent>
    </Box>
  );
}
