import { useCallback, useEffect, useMemo, useState } from 'react';
import useMediaQuery from '@mui/material/useMediaQuery';
import Alert from '@mui/material/Alert';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import MuiButton from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import { getSecurityLog, type SecurityEvent, type SecurityLogFilter } from '../api/securityLogApi';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { ListToolbar } from '../components/common/ListToolbar';
import { Loading } from '../components/common/Loading';
import { useAuth } from '../context/AuthContext';
import { useListAddress } from '../hooks/useListAddress';
import { tr } from '../i18n/translate';
import { StepUpMailWarning } from '../components/step-up/StepUpMailWarning';
import { adminDateTime } from '../utils/adminDate';
import { isDate, oneOf } from '../utils/listFilters';
import { alertText } from '../utils/securityAlerts';
import { SECURITY_TOPICS, securityLabel } from '../utils/securityEvents';
import { PageSection } from './PageSection';

const OUTCOME_COLOR = { SUCCESS: 'success', FAILURE: 'warning', DENIED: 'error' } as const;

/**
 * V10 (SEC-09-05): admins read the security log — sign-ins, refused requests,
 * coach access, share links, imports, exports and admin changes. Read-only.
 */
export function SecurityLogPage() {
  const { token } = useAuth();
  const list = useListAddress({
    topic: oneOf(SECURITY_TOPICS.map((topic) => topic.key)),
    type: oneOf(SECURITY_TOPICS.flatMap((topic) => topic.events)),
    outcome: oneOf(['SUCCESS', 'FAILURE', 'DENIED']),
    account: (value) => /^\d+$/.test(value),
    from: isDate,
    to: isDate,
  });
  const { topic, type, outcome, account, from, to } = list.filters;
  const [events, setEvents] = useState<SecurityEvent[]>([]);
  const [names, setNames] = useState<Record<string, string> | null>(null);
  const [alerts, setAlerts] = useState<string[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const narrow = useMediaQuery('(max-width:599.95px)');

  const filter = useMemo<SecurityLogFilter>(() => {
    const types = type ? [type] : SECURITY_TOPICS.find((item) => item.key === topic)?.events;
    return Object.fromEntries(
      Object.entries({ types, outcome, accountId: account, from, to }).filter(([, value]) => Boolean(value)),
    );
  }, [topic, type, outcome, account, from, to]);

  const load = useCallback(async (nextPage: number, append: boolean) => {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      const log = await getSecurityLog(token, filter, nextPage);
      setEvents((current) => (append ? [...current, ...log.events.content] : log.events.content));
      setNames((current) => (log.accountNames ? { ...(append ? current : {}), ...log.accountNames } : null));
      setAlerts(log.recentAlerts);
      setTotal(log.events.totalElements);
      setPage(log.events.page);
      setHasMore(!log.events.last);
    } catch (caught) {
      if (!append) setEvents([]);
      setError(caught instanceof Error ? tr(caught.message) : tr('Could not load the security log.'));
    } finally {
      setLoading(false);
    }
  }, [token, filter]);

  useEffect(() => {
    void load(0, false);
  }, [load]);

  /** D-104-6: names for someone who may view users, numbers otherwise. */
  const person = (id: number) => (names ? names[id] ?? tr('Deleted account {number}', { number: id }) : String(id));
  const target = (event: SecurityEvent) => {
    if (!event.targetType) return '—';
    if (event.targetType === 'user' && event.targetId) return person(event.targetId);
    return `${tr(event.targetType)}${event.targetId ? ` #${event.targetId}` : ''}`;
  };
  const chosenTopics = topic ? SECURITY_TOPICS.filter((item) => item.key === topic) : SECURITY_TOPICS;
  const fields = (event: SecurityEvent): [string, string][] => [
    [tr('Account'), event.actorId == null ? '—' : person(event.actorId)],
    [tr('Network'), event.ipAddress ?? '—'],
    [tr('Target'), target(event)],
    [tr('Detail'), event.detail ?? ''],
  ];
  const outcomeChip = (event: SecurityEvent) => <Chip size="small" color={OUTCOME_COLOR[event.outcome]} label={securityLabel(event.outcome)} />;

  return (
    <PageSection title={tr('Security log')} subtitle={tr('Sign-ins, refused requests and admin changes. Kept for 12 months and cannot be edited.')}>
      <StepUpMailWarning token={token} />
      <Stack spacing={2}>
        {alerts.length > 0 && (
          <Alert severity="warning">
            <Typography variant="subtitle2" sx={{ mb: 0.5 }}>{tr('Recent alerts')}</Typography>
            {alerts.slice(0, 5).map((alert) => (
              <Typography key={alert} variant="body2">{alertText(alert)}</Typography>
            ))}
          </Alert>
        )}

        <ListToolbar list={list} entityLabel="events" filters={[
          { key: 'topic', kind: 'choice', label: tr('Topic'), clears: ['type'],
            options: SECURITY_TOPICS.map((item) => ({ value: item.key, label: tr(item.label) })) },
          { key: 'type', kind: 'choice', label: tr('Event'),
            options: chosenTopics.flatMap((item) => item.events.map((name) => ({
              value: name, label: topic ? securityLabel(name) : `${tr(item.label)} · ${securityLabel(name)}`,
            }))) },
          { key: 'outcome', kind: 'choice', label: tr('Outcome'),
            options: [{ value: 'SUCCESS', label: tr('Success') }, { value: 'FAILURE', label: tr('Failure') }, { value: 'DENIED', label: tr('Denied') }] },
          { key: 'from', kind: 'date', label: tr('From') },
          { key: 'to', kind: 'date', label: tr('To') },
          { key: 'account', kind: 'text', label: tr('Account number') },
        ]} />

        {error && <ErrorMessage message={error} tryAgain onRetry={() => void load(0, false)} />}
        {loading && events.length === 0 && <Loading variant="table" />}
        {!loading && !error && events.length === 0 && <Typography variant="body2">{tr('No events match these filters.')}</Typography>}
        {events.length > 0 && narrow && (
          <Stack spacing={1} component="ul" aria-label={tr('Security events')} sx={{ listStyle: 'none', m: 0, p: 0 }}>
            {events.map((event) => (
              <Card key={event.id} component="li" variant="outlined">
                <CardContent sx={{ py: 1.5, '&:last-child': { pb: 1.5 }, overflowWrap: 'anywhere' }}>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>{securityLabel(event.eventType)}</Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>{adminDateTime(event.occurredAt)}</Typography>
                  {outcomeChip(event)}
                  {fields(event).filter(([, value]) => value && value !== '—').map(([label, value]) => (
                    <Typography key={label} variant="body2">{label}: {value}</Typography>
                  ))}
                </CardContent>
              </Card>
            ))}
          </Stack>
        )}
        {events.length > 0 && !narrow && (
          <Card>
            <TableContainer>
              <Table size="small" aria-label={tr('Security events')}>
                <TableHead>
                  <TableRow>
                    <TableCell>{tr('When')}</TableCell>
                    <TableCell>{tr('Event')}</TableCell>
                    <TableCell>{tr('Outcome')}</TableCell>
                    <TableCell>{tr('Account')}</TableCell>
                    <TableCell>{tr('Network')}</TableCell>
                    <TableCell>{tr('Target')}</TableCell>
                    <TableCell>{tr('Detail')}</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {events.map((event) => (
                    <TableRow key={event.id}>
                      <TableCell sx={{ whiteSpace: 'nowrap' }}>{adminDateTime(event.occurredAt)}</TableCell>
                      <TableCell>{securityLabel(event.eventType)}</TableCell>
                      <TableCell>{outcomeChip(event)}</TableCell>
                      {fields(event).map(([label, value]) => <TableCell key={label}>{value}</TableCell>)}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Card>
        )}

        <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
          <Typography variant="body2" color="text.secondary">
            {tr('Showing {shown} of {total}', { shown: events.length, total })}
          </Typography>
          {hasMore && (
            <MuiButton variant="outlined" color="secondary" onClick={() => void load(page + 1, true)} disabled={loading}>
              {tr('Load more')}
            </MuiButton>
          )}
        </Stack>
      </Stack>
    </PageSection>
  );
}
