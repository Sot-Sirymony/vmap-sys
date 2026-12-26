import { useCallback, useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { listCohorts } from '../api/cohortApi';
import { CohortForm, useCoaches } from '../components/cohorts/CohortForm';
import { CohortRow } from '../components/cohorts/CohortRow';
import { JoinCode } from '../components/cohorts/JoinCode';
import { Button } from '../components/common/Button';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { Loading } from '../components/common/Loading';
import { ShowArchivedToggle } from '../components/common/ShowArchivedToggle';
import { StepUpMailWarning } from '../components/step-up/StepUpMailWarning';
import { useAuth } from '../context/AuthContext';
import { tr } from '../i18n/translate';
import type { Cohort } from '../types/vision';
import { PageSection } from './PageSection';
import { can } from '../utils/permissions';

/** V9 (v0.1 FR-01, FR-20): admins create cohorts, choose coaches, and manage members. */
export function CohortsPage() {
  const { token, user } = useAuth();
  const isAdmin = can(user, 'MANAGE_COHORTS');
  const [cohorts, setCohorts] = useState<Cohort[] | null>(null);
  const [error, setError] = useState('');
  const [adding, setAdding] = useState(false);
  const [created, setCreated] = useState<Cohort | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const coaches = useCoaches(isAdmin ? token : null);

  const load = useCallback(async () => {
    if (!token || !isAdmin) {
      return;
    }
    try {
      setCohorts(await listCohorts(token));
      setError('');
    } catch (loadError) {
      setError(loadError instanceof Error ? tr(loadError.message) : tr('Unable to load cohorts.'));
    }
  }, [token, isAdmin]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!isAdmin) {
    return (
      <PageSection title={tr('Cohorts')} subtitle={tr('Groups of participants and their coaches')}>
        <Alert severity="info">{tr('Only an administrator can manage cohorts.')}</Alert>
      </PageSection>
    );
  }

  const replace = (updated: Cohort) => setCohorts((current) => (current ?? []).map((cohort) => (cohort.id === updated.id ? updated : cohort)));
  const shown = (cohorts ?? []).filter((cohort) => showArchived || !cohort.archived);
  const close = () => {
    setAdding(false);
    setCreated(null);
  };

  return (
    <PageSection title={tr('Cohorts')} subtitle={tr('Groups of participants and their coaches')}
      actions={<Button type="button" onClick={() => setAdding(true)}>{tr('New cohort')}</Button>}>
      <StepUpMailWarning token={token} />
      <Stack spacing={2}>
        {error && <ErrorMessage message={error} tryAgain onRetry={() => void load()} />}
        {!cohorts && !error && <Loading />}
        {cohorts?.some((cohort) => cohort.archived) && (
          <ShowArchivedToggle checked={showArchived} onToggle={() => setShowArchived((current) => !current)} />
        )}
        {cohorts && shown.length === 0 && (
          <EmptyState>{tr('A cohort is a group of participants with one coach, who reads their plans and comments on them.')}</EmptyState>
        )}
        {token && shown.map((cohort) => (
          <CohortRow key={cohort.id} token={token} cohort={cohort} coaches={coaches} onChanged={replace} onReload={() => void load()} />
        ))}
      </Stack>
      <Dialog open={adding} onClose={close} maxWidth="xs" fullWidth>
        <DialogTitle>{created ? tr('Cohort "{name}" created', { name: created.name }) : tr('New cohort')}</DialogTitle>
        <DialogContent>
          {created ? (
            <Stack spacing={1.5}>
              <Typography variant="body2">{tr('Participants join with this code.')}</Typography>
              <JoinCode code={created.joinCode} cohortName={created.name} />
            </Stack>
          ) : (
            <Stack spacing={1.5}>
              <Typography variant="body2">{tr('Naming a coach gives that account the coach role. They must register first.')}</Typography>
              <CohortForm token={token} coaches={coaches} submitLabel={tr('Create cohort')} onSaved={(saved) => { setCreated(saved); void load(); }} />
            </Stack>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button type="button" variant="secondary" onClick={close}>{created ? tr('Done') : tr('Cancel')}</Button>
        </DialogActions>
      </Dialog>
    </PageSection>
  );
}
