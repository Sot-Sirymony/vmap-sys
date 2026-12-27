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
import { keepPlanDraft, listPlanDrafts } from '../api/aiPlanApi';
import { listDreams } from '../api/dreamApi';
import { getSetupChecklist } from '../api/growthApi';
import { QuickCheckCard } from '../components/coaching/QuickCheckCard';
import { Button } from '../components/common/Button';
import { DreamsIcon } from '../components/common/concept-icons';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { Loading } from '../components/common/Loading';
import { STAGES, currentStage } from '../components/plan-builder/draftModel';
import { Disclosure } from '../components/plan-builder/parts';
import { useAuth } from '../context/AuthContext';
import { shortDate } from '../i18n/formatDate';
import { useI18n } from '../i18n/I18nContext';
import type { SetupChecklist } from '../types/growth';
import type { Dream, PlanDraftSummary } from '../types/vision';
import { guidePath } from '../utils/planChain';
import { isInView, offered } from '../utils/visibility';
import { PageSection } from './PageSection';

const SETUP_LABELS: Record<string, string> = {
  profileAssessment: 'Take the profile assessment',
  chainFullCheck: 'Take the full check',
  dream: 'Choose your current dream and write why it matters',
  goals: 'Add goals to the current dream',
  steps: 'Add steps to those goals',
  focusChainPlan: 'Write a plan for your focus barrier',
};

/** FR-113-03: from this many days before the end, the row says that the draft will go, and offers Keep it. */
const LAST_DAYS = 14;
const DAY = 24 * 3600 * 1000;

const isEnding = (draft: PlanDraftSummary) => new Date(draft.expiresAt).getTime() - Date.now() <= LAST_DAYS * DAY;

/** FR-113-02: drafts of dreams in view, the current dream's first, then the newest. */
export function draftsInOrder(drafts: PlanDraftSummary[], dreams: Dream[]): PlanDraftSummary[] {
  const shown = new Map(dreams.filter((dream) => !dream.archived && isInView(dream)).map((dream) => [dream.id, dream]));
  return drafts.filter((draft) => shown.has(draft.dreamId)).sort((a, b) =>
    Number(shown.get(b.dreamId)?.current ?? false) - Number(shown.get(a.dreamId)?.current ?? false)
    || b.updatedAt.localeCompare(a.updatedAt));
}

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
  const [chosen, setChosen] = useState('');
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
      const current = active.find((dream) => dream.current) ?? (active.length === 1 ? active[0] : null);
      setDreams(active);
      setChosen((before) => before || (current ? String(current.id) : ''));
      setSetup(checklist);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : t('Unable to load the setup.'));
    }
  }, [token, t, loadDrafts]);

  useEffect(() => {
    void load();
  }, [load]);

  const inProgress = draftsInOrder(drafts, dreams);
  const setupDone = setup !== null && setup.done >= setup.items.length;
  const setupTitle = setup ? t('Guided setup: {done} of {count} done', { done: setup.done, count: setup.items.length }) : '';
  const setupItems = setup && (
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
          {inProgress.length > 0 && token && (
            <PlansInProgress token={token} drafts={inProgress} onKept={(dreamId, expiresAt) => setDrafts((current) =>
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
          <Card variant="outlined">
            <CardContent>
              {/* V113 (FR-113-05): any dream can be planned; the choice does not change the current dream. */}
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ alignItems: { sm: 'center' } }}>
                <TextField select size="small" label={t('Dream to plan')} value={chosen} sx={{ flex: 1, minWidth: 0 }}
                  onChange={(event) => setChosen(event.target.value)}>
                  {offered(dreams, chosen).map((dream) => (
                    <MenuItem key={dream.id} value={String(dream.id)} sx={{ whiteSpace: 'normal' }}>
                      {dream.current ? t('{title} (current dream)', { title: dream.title }) : dream.title}
                    </MenuItem>
                  ))}
                </TextField>
                <Button variant={inProgress.length > 0 ? 'secondary' : 'primary'} disabled={!chosen} onClick={() => navigate(`/dreams/${chosen}/build`)}>
                  {t('Open the plan builder')}
                </Button>
              </Stack>
            </CardContent>
          </Card>
          {token && <QuickCheckCard token={token} />}
          {setupDone && <Disclosure label={setupTitle}>{setupItems}</Disclosure>}
        </Stack>
      )}
    </PageSection>
  );
}

function PlansInProgress({ token, drafts, onKept }: Readonly<{
  token: string;
  drafts: PlanDraftSummary[];
  onKept: (dreamId: number, expiresAt: string) => void;
}>) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [busy, setBusy] = useState<number | null>(null);
  const [failed, setFailed] = useState<{ dreamId: number; message: string } | null>(null);
  const [kept, setKept] = useState('');

  async function keep(draft: PlanDraftSummary) {
    setBusy(draft.dreamId);
    setFailed(null);
    setKept('');
    try {
      const saved = await keepPlanDraft(token, draft.dreamId);
      onKept(draft.dreamId, saved.expiresAt);
      setKept(t('"{dream}" is kept until {date}.', { dream: draft.dreamTitle, date: shortDate(saved.expiresAt) }));
      // The button is gone, so the focus goes to the one beside it.
      document.getElementById(`continue-plan-${draft.dreamId}`)?.focus();
    } catch (failure) {
      setFailed({ dreamId: draft.dreamId, message: failure instanceof Error ? t(failure.message) : t('This plan could not be kept. Try again.') });
    } finally {
      setBusy(null);
    }
  }

  return (
    <Card component="section" aria-labelledby="plans-in-progress">
      <CardContent>
        <Typography id="plans-in-progress" variant="subtitle1" component="h2">{t('Plans in progress')}</Typography>
        <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
          {drafts.map((draft, index) => {
            const ending = isEnding(draft);
            const stage = STAGES.find((item) => item.id === currentStage(draft.stage));
            return (
              <Box component="li" key={draft.dreamId} data-testid="plan-in-progress"
                sx={{ py: 1.5, borderTop: index > 0 ? '1px solid var(--divider)' : 'none', display: 'grid', gap: 1 }}>
                <Box sx={{ display: 'flex', gap: 1.5, alignItems: { sm: 'center' }, justifyContent: 'space-between', flexDirection: { xs: 'column', sm: 'row' } }}>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography variant="body1" sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>{draft.dreamTitle}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      {t('Stage: {stage}', { stage: t(stage?.label ?? 'Your dream') })} · {t('Last changed {date}', { date: shortDate(draft.updatedAt) })}
                    </Typography>
                    <Typography variant="body2" sx={{ color: ending ? 'var(--tint-warning-fg)' : 'text.secondary' }}>
                      {t(ending ? 'Will be deleted on {date}' : 'Kept until {date}', { date: shortDate(draft.expiresAt) })}
                    </Typography>
                  </Box>
                  <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                    {/* DESIGN.md: one solid button; the plan at the top is the one to carry on with. */}
                    <Button id={`continue-plan-${draft.dreamId}`} variant={index === 0 ? 'primary' : 'secondary'}
                      aria-label={t('Continue the plan for {dream}', { dream: draft.dreamTitle })}
                      onClick={() => navigate(`/dreams/${draft.dreamId}/build`)}>
                      {t('Continue')}
                    </Button>
                    {ending && (
                      <Button variant="secondary" busy={busy === draft.dreamId} aria-label={t('Keep it: {dream}', { dream: draft.dreamTitle })}
                        onClick={() => void keep(draft)}>
                        {t('Keep it')}
                      </Button>
                    )}
                  </Box>
                </Box>
                {failed?.dreamId === draft.dreamId && <ErrorMessage message={failed.message} />}
              </Box>
            );
          })}
        </Box>
        <Typography role="status" variant="body2" color="text.secondary">{kept}</Typography>
      </CardContent>
    </Card>
  );
}
