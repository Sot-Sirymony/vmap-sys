import { useCallback, useEffect, useState } from 'react';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Link from '@mui/material/Link';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { Link as RouterLink, useNavigate } from 'react-router';
import { listPlanDrafts } from '../api/aiPlanApi';
import { listDreams } from '../api/dreamApi';
import { getSetupChecklist } from '../api/growthApi';
import { QuickCheckCard } from '../components/coaching/QuickCheckCard';
import { Button } from '../components/common/Button';
import { DreamsIcon } from '../components/common/concept-icons';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { Loading } from '../components/common/Loading';
import { Disclosure } from '../components/plan-builder/parts';
import { PlansInProgress } from '../components/plan-builder/PlansInProgress';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../i18n/I18nContext';
import type { SetupChecklist } from '../types/growth';
import type { Dream, PlanDraftSummary } from '../types/vision';
import { guidePath } from '../utils/planChain';
import { offered } from '../utils/visibility';
import { PageSection } from './PageSection';

const SETUP_LABELS: Record<string, string> = {
  profileAssessment: 'Take the profile assessment',
  chainFullCheck: 'Take the full check',
  dream: 'Choose your current dream and write why it matters',
  goals: 'Add goals to the current dream',
  steps: 'Add steps to those goals',
  focusChainPlan: 'Write a plan for your focus barrier',
};

/**
 * V66 (GS-FR-02, D-66-9): the sidebar's Build my plan. V113: the plans in
 * progress come first, then the builder for any dream, and the guided setup,
 * which folds into one line at the end once it is done.
 */
export function BuildMyPlanPage() {
  const { t } = useI18n();
  const { token } = useAuth();
  const navigate = useNavigate();
  const [setup, setSetup] = useState<SetupChecklist | null>(null);
  const [dreams, setDreams] = useState<Dream[]>([]);
  const [picked, setPicked] = useState('');
  const [drafts, setDrafts] = useState<PlanDraftSummary[]>([]);
  const [draftsFailed, setDraftsFailed] = useState(false);
  const [error, setError] = useState('');

  const loadDrafts = useCallback(async () => {
    if (!token) return;
    try {
      setDrafts(await listPlanDrafts(token));
      setDraftsFailed(false);
    } catch {
      setDraftsFailed(true);
    }
  }, [token]);

  const load = useCallback(async () => {
    if (!token) return;
    setError('');
    try {
      const [checklist, found] = await Promise.all([getSetupChecklist(token), listDreams(token), loadDrafts()]);
      const active = found.filter((dream) => !dream.archived);
      setDreams(active);
      setSetup(checklist);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : t('Unable to load the setup.'));
    }
  }, [token, t, loadDrafts]);

  useEffect(() => {
    void load();
  }, [load]);

  // V111: a plan in progress has its own Continue, so the choice is for the other dreams (V113, FR-113-05).
  const started = new Set(drafts.map((draft) => draft.dreamId));
  const startable = offered(dreams).filter((dream) => !started.has(dream.id));
  const first = startable.find((dream) => dream.current) ?? (startable.length === 1 ? startable[0] : null);
  const chosen = startable.some((dream) => String(dream.id) === picked) ? picked : String(first?.id ?? '');
  const setupDone = setup !== null && setup.done >= setup.items.length;
  const setupTitle = setup ? t('Guided setup: {done} of {count} done', { done: setup.done, count: setup.items.length }) : '';
  const setupItems = setup && (
    <>
    {/* V134 (FR-134-08): an offer, never counted, so it holds nothing back. */}
    <Typography variant="body2" sx={{ mt: 1 }}>
      {t('Optional, before you start:')}{' '}
      <Link component={RouterLink} to="/my-situation">{t('Write down what you have today')}</Link>
    </Typography>
    <Stack component="ol" spacing={{ xs: 0, sm: 1 }} sx={{ listStyle: 'none', pl: 1, mt: 1, mb: 0 }}>
      {setup.items.map((item) => (
        <Box component="li" key={item.key} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Typography variant="body2" component="span" role="img" aria-label={item.done ? t('Done') : t('Not done')}>
            {item.done ? '✓' : '○'}
          </Typography>
          {/* 44 px for a finger. */}
          <Link component={RouterLink} to={item.link} sx={{ display: 'inline-flex', alignItems: 'center', minHeight: { xs: 44, sm: 0 } }}>
            {t(SETUP_LABELS[item.key] ?? item.key)}
          </Link>
        </Box>
      ))}
    </Stack>
    </>
  );

  return (
    <PageSection title={t('Build my plan')} subtitle={t('Carry on with a plan, or start one for any of your dreams')}>
      {error && <ErrorMessage message={error} onRetry={() => void load()} />}
      {!setup && !error && <Loading />}
      {/* V99 (FR-99-16, FR-99-19): first the dream; the rest of the setup is offered after it. */}
      {setup && dreams.length === 0 && (
        <EmptyState headline={t('Every plan starts with a dream')} icon={DreamsIcon}
          action={<Button onClick={() => navigate(guidePath())}>{t('Start my first dream')}</Button>}>
          {t('Choose a part of your life and describe one dream. Goals, steps and tasks come after it.')}
        </EmptyState>
      )}
      {setup && dreams.length > 0 && (
        <Stack spacing={2}>
          {draftsFailed && (
            <ErrorMessage message={t('Your plans in progress could not be loaded.')} tryAgain onRetry={() => void loadDrafts()} />
          )}
          {drafts.length > 0 && token && (
            <PlansInProgress token={token} drafts={drafts} onKept={(dreamId, expiresAt) => setDrafts((current) =>
              current.map((draft) => (draft.dreamId === dreamId ? { ...draft, expiresAt } : draft)))} />
          )}
          {!setupDone && (
            <Card>
              <CardContent>
                <Typography variant="subtitle1" component="h2">{setupTitle}</Typography>
                {setupItems}
              </CardContent>
            </Card>
          )}
          {startable.length > 0 && (
            <Card variant="outlined">
              <CardContent>
                {/* V113 (FR-113-05): any dream can be planned; the choice does not change the current dream. */}
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ alignItems: { sm: 'center' } }}>
                  <TextField select size="small" label={t('Dream to plan')} value={chosen} sx={{ flex: 1, minWidth: 0 }}
                    onChange={(event) => setPicked(event.target.value)}>
                    {startable.map((dream) => (
                      <MenuItem key={dream.id} value={String(dream.id)} sx={{ whiteSpace: 'normal' }}>
                        {dream.current ? t('{title} (current dream)', { title: dream.title }) : dream.title}
                      </MenuItem>
                    ))}
                  </TextField>
                  <Button variant={drafts.length > 0 ? 'secondary' : 'primary'} disabled={!chosen} onClick={() => navigate(`/dreams/${chosen}/build`)}>
                    {t('Open the plan builder')}
                  </Button>
                </Stack>
              </CardContent>
            </Card>
          )}
          {token && <QuickCheckCard token={token} />}
          {setupDone && <Disclosure label={setupTitle}>{setupItems}</Disclosure>}
        </Stack>
      )}
    </PageSection>
  );
}
