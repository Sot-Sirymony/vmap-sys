import { useCallback, useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import Link from '@mui/material/Link';
import { Link as RouterLink } from 'react-router';
import { listChainPlans, saveChainPlan } from '../api/growthApi';
import { Button } from '../components/common/Button';
import { DraftRestoreBar } from '../components/common/DraftRestoreBar';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { Loading } from '../components/common/Loading';
import { PrivacyLine } from '../components/growth/PrivacyLine';
import { useAuth } from '../context/AuthContext';
import { failed } from '../hooks/useArchiveUndo';
import { useFormDraft } from '../hooks/useFormDraft';
import { useI18n } from '../i18n/I18nContext';
import type { ChainPlan, ChainPlanRequest, ChainPlanStatus } from '../types/growth';
import { CHAIN_LABELS } from '../utils/chains';
import { PageSection } from './PageSection';

const STATUS_LABELS: Record<ChainPlanStatus, string> = {
  NOT_STARTED: 'Not started',
  IN_PROGRESS: 'In progress',
  DONE: 'Done',
};

/**
 * V66 (GS-FR-25): one plan per chain: the limiting belief, a truer statement,
 * one action this week and a status. The focus chain from the latest full
 * check comes first; each chain shows the inner blockers already linked to it.
 */
export function ChainPlansPage() {
  const { t } = useI18n();
  const { token } = useAuth();
  const [plans, setPlans] = useState<ChainPlan[] | null>(null);
  const [loadError, setLoadError] = useState('');

  const load = useCallback(async () => {
    if (!token) return;
    setLoadError('');
    try {
      setPlans(await listChainPlans(token));
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : t('Unable to load chain plans.'));
    }
  }, [token, t]);

  useEffect(() => {
    void load();
  }, [load]);

  const hasFocus = plans?.some((plan) => plan.focus) ?? false;
  // V105 (FR-105-14): one solid button, on the plan being changed.
  const [editing, setEditing] = useState<string | null>(null);

  return (
    <PageSection title={t('Chain Plans')} subtitle={t('A plan for each chain that holds you back, starting with your focus chain')}>
      <PrivacyLine kind="plan" />
      {loadError && <ErrorMessage message={loadError} onRetry={() => void load()} />}
      {!plans && !loadError && <Loading />}
      {plans && (
        <Stack spacing={2}>
          {!hasFocus && (
            <Alert severity="info">
              {t('Take the full chain check to find your focus chain.')}{' '}
              <Link component={RouterLink} to="/assessment">{t('Go to the Assessment')}</Link>
            </Alert>
          )}
          {plans.map((plan) => (
            <PlanCard key={plan.chainKey} plan={plan} token={token} onSaved={setPlans}
              editing={editing === plan.chainKey} onEdit={() => setEditing(plan.chainKey)} />
          ))}
        </Stack>
      )}
    </PageSection>
  );
}

function PlanCard({ plan, token, onSaved, editing, onEdit }: {
  plan: ChainPlan; token: string | null; onSaved: (plans: ChainPlan[]) => void; editing: boolean; onEdit: () => void;
}) {
  const { t } = useI18n();
  const [draft, setDraft] = useState<ChainPlanRequest>({
    limitingBelief: plan.limitingBelief ?? '',
    counterStatement: plan.counterStatement ?? '',
    weekAction: plan.weekAction ?? '',
    status: plan.status,
  });
  const unsaved = useFormDraft({ name: 'chain-plan', id: plan.chainKey, open: true, values: draft, onRestore: setDraft });
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  async function save() {
    if (!token) return;
    setError('');
    setSaved(false);
    const settled = unsaved.saving();
    try {
      onSaved(await saveChainPlan(token, plan.chainKey, draft));
      settled();
      setSaved(true);
    } catch (failure) {
      setError(failed(t('This plan could not be saved.'), failure));
    }
  }

  return (
    <Card variant={plan.focus ? 'elevation' : 'outlined'}>
      <CardContent onChange={onEdit} onFocus={onEdit}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 1, mb: 2 }}>
          <Typography variant="subtitle1" component="h2">
            {plan.number}. {t(CHAIN_LABELS[plan.chainKey])}
          </Typography>
          {plan.focus && <Chip size="small" color="primary" label={t('Focus chain')} />}
          {plan.score != null && <Chip size="small" variant="outlined" label={t('Score {score} of 10', { score: plan.score })} />}
        </Stack>
        <Stack spacing={2}>
          {unsaved.offered && <DraftRestoreBar onRestore={unsaved.restore} onDiscard={unsaved.discard} />}
          <TextField multiline minRows={2} label={t('The limiting belief')} value={draft.limitingBelief ?? ''}
            onChange={(event) => setDraft({ ...draft, limitingBelief: event.target.value })} slotProps={{ htmlInput: { maxLength: 1000 } }} />
          <TextField multiline minRows={2} label={t('A truer statement')} value={draft.counterStatement ?? ''}
            onChange={(event) => setDraft({ ...draft, counterStatement: event.target.value })} slotProps={{ htmlInput: { maxLength: 1000 } }} />
          <TextField label={t('One action this week')} value={draft.weekAction ?? ''}
            onChange={(event) => setDraft({ ...draft, weekAction: event.target.value })} slotProps={{ htmlInput: { maxLength: 1000 } }} />
          <TextField select label={t('Status')} value={draft.status} sx={{ maxWidth: 240 }}
            onChange={(event) => setDraft({ ...draft, status: event.target.value as ChainPlanStatus })}>
            {(Object.keys(STATUS_LABELS) as ChainPlanStatus[]).map((status) => (
              <MenuItem key={status} value={status}>{t(STATUS_LABELS[status])}</MenuItem>
            ))}
          </TextField>
          {plan.innerBlockers.length > 0 && (
            <div>
              <Typography variant="body2" color="text.secondary">{t('Inner blockers linked to this chain')}</Typography>
              <ul style={{ margin: 0 }}>
                {plan.innerBlockers.map((blocker) => (
                  <li key={blocker.id}><Typography variant="body2">{blocker.blocker}</Typography></li>
                ))}
              </ul>
            </div>
          )}
          {error && <Alert severity="error">{error}</Alert>}
          <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
            <Button variant={editing ? 'primary' : 'secondary'} onClick={() => void save()}>{t('Save plan')}</Button>
            {saved && <Typography variant="body2" role="status">{t('Saved.')}</Typography>}
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  );
}
