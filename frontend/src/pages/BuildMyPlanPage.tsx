import { useCallback, useEffect, useState } from 'react';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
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
import { PlansInProgress } from '../components/plan-builder/PlansInProgress';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../i18n/I18nContext';
import type { SetupChecklist } from '../types/growth';
import type { Dream, PlanDraftSummary } from '../types/vision';
import { guidePath } from '../utils/planChain';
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
 * V66 (GS-FR-02, D-66-9): the sidebar's Build my plan. The guided setup in its
 * order, each item linked to its page, and a way into the plan builder for the
 * current dream. V111 (FR-111-24): plans that were started stand first.
 */
export function BuildMyPlanPage() {
  const { t } = useI18n();
  const { token } = useAuth();
  const navigate = useNavigate();
  const [setup, setSetup] = useState<SetupChecklist | null>(null);
  const [current, setCurrent] = useState<Dream | null>(null);
  const [drafts, setDrafts] = useState<PlanDraftSummary[]>([]);
  const [hasDreams, setHasDreams] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!token) return;
    setError('');
    try {
      const [checklist, dreams, started] = await Promise.all([
        getSetupChecklist(token),
        listDreams(token),
        // Without the list the page works as before.
        listPlanDrafts(token).catch(() => []),
      ]);
      setDrafts(started);
      setSetup(checklist);
      setHasDreams(dreams.length > 0);
      setCurrent(dreams.find((dream) => dream.current && !dream.archived) ?? null);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : t('Unable to load the setup.'));
    }
  }, [token, t]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <PageSection title={t('Build my plan')} subtitle={t('Set up in order, then build the plan for your current dream')}>
      {error && <ErrorMessage message={error} onRetry={() => void load()} />}
      {!setup && !error && <Loading />}
      {/* V99 (FR-99-16, FR-99-19): first the dream; the rest of the setup is offered after it. */}
      {setup && !hasDreams && (
        <EmptyState headline={t('Every plan starts with a dream')} icon={DreamsIcon}
          action={<Button onClick={() => navigate(guidePath())}>{t('Start my first dream')}</Button>}>
          {t('Choose a part of your life and describe one dream. Goals, steps and tasks come after it.')}
        </EmptyState>
      )}
      {setup && hasDreams && (
        <Stack spacing={2}>
          {drafts.length > 0 && <PlansInProgress drafts={drafts} />}
          <Card>
            <CardContent>
              <Typography variant="subtitle1" component="h2">
                {t('Guided setup: {done} of {count} done', { done: setup.done, count: setup.items.length })}
              </Typography>
              <Stack component="ol" spacing={1} sx={{ pl: 3, mt: 1, mb: 0 }}>
                {setup.items.map((item) => (
                  <li key={item.key}>
                    <Typography variant="body2" component="span" sx={{ mr: 1 }} aria-label={item.done ? t('Done') : t('Not done')}>
                      {item.done ? '✓' : '○'}
                    </Typography>
                    <Link component={RouterLink} to={item.link}>{t(SETUP_LABELS[item.key] ?? item.key)}</Link>
                  </li>
                ))}
              </Stack>
            </CardContent>
          </Card>
          <Card variant="outlined">
            <CardContent>
              {current ? (
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ alignItems: { sm: 'center' } }}>
                  <Typography variant="body1">{t('Current dream: {title}', { title: current.title })}</Typography>
                  {!drafts.some((draft) => draft.dreamId === current.id) && (
                    <Button variant={drafts.length > 0 ? 'secondary' : 'primary'} onClick={() => navigate(`/dreams/${current.id}/build`)}>
                      {t('Open the plan builder')}
                    </Button>
                  )}
                </Stack>
              ) : (
                <Typography variant="body1">
                  {t('Choose a current dream first.')} <Link component={RouterLink} to="/dreams">{t('Go to Dreams')}</Link>
                </Typography>
              )}
            </CardContent>
          </Card>
          {token && <QuickCheckCard token={token} />}
        </Stack>
      )}
    </PageSection>
  );
}
