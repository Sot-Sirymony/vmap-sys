import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Checkbox from '@mui/material/Checkbox';
import Chip from '@mui/material/Chip';
import FormControlLabel from '@mui/material/FormControlLabel';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import Link from '@mui/material/Link';
import { Link as RouterLink } from 'react-router';
import { listChainPlans, saveChainPlan, setWeekActionDone } from '../api/growthApi';
import { WhenToUse } from '../components/growth/WhenToUse';
import { Button } from '../components/common/Button';
import { Disclosure } from '../components/common/Disclosure';
import { DraftRestoreBar } from '../components/common/DraftRestoreBar';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { Loading } from '../components/common/Loading';
import { AddToPlan } from '../components/growth/AddToPlan';
import { ChainChange } from '../components/growth/ChainChange';
import { NotTherapyLine } from '../components/growth/CheckProgress';
import { PrivacyLine } from '../components/growth/PrivacyLine';
import { useAuth } from '../context/AuthContext';
import { failed } from '../hooks/useArchiveUndo';
import { useEntryTasks, type EntryTasks } from '../hooks/useEntryTasks';
import { useFormDraft, type FormDraft } from '../hooks/useFormDraft';
import { useI18n } from '../i18n/I18nContext';
import type { ChainPlan, ChainPlanRequest, ChainPlanStatus } from '../types/growth';
import { fullStrength, strengthText } from '../utils/barrierStrength';
import { CHAIN_LABELS } from '../utils/chains';
import { CHAIN_PROMPTS, type ChainPrompt } from '../utils/chainPrompts';
import { formatDay } from '../utils/formatDay';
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
  const entryTasks = useEntryTasks('WEEK_ACTION');
  // V107 (FR-107-18): one plan is open, and only that one has a solid button (V105, FR-105-14). Until the person
  // chooses, it is the focus chain or the first in progress; '' is a plan the person closed.
  const [chosen, setChosen] = useState<string | null>(null);
  const openKey = chosen ?? (plans?.find((plan) => plan.focus) ?? plans?.find((plan) => plan.status === 'IN_PROGRESS') ?? plans?.[0])?.chainKey;

  return (
    <PageSection title={t('Chain Plans')} subtitle={t('A plan for each barrier that holds you back, starting with your focus barrier')}>
      <WhenToUse page="chain-plans" />
      <PrivacyLine kind="plan" />
      {loadError && <ErrorMessage message={loadError} onRetry={() => void load()} />}
      {!plans && !loadError && <Loading />}
      {plans && (
        <Stack spacing={2}>
          {!hasFocus && (
            <Alert severity="info">
              {t('Take the full check to find your focus barrier.')}{' '}
              <Link component={RouterLink} to="/assessment">{t('Go to the Assessment')}</Link>
            </Alert>
          )}
          {plans.map((plan) => (
            <PlanCard key={plan.chainKey} plan={plan} token={token} onSaved={(next) => {
              // The plan being worked on stays open, also when it is no longer the first in progress.
              setChosen(plan.chainKey);
              setPlans(next);
            }}
              open={openKey === plan.chainKey} onToggle={(open) => setChosen(open ? plan.chainKey : '')} entryTasks={entryTasks} />
          ))}
          <NotTherapyLine />
        </Stack>
      )}
    </PageSection>
  );
}

type PlanCardProps = Readonly<{
  plan: ChainPlan;
  token: string | null;
  onSaved: (plans: ChainPlan[]) => void;
  open: boolean;
  onToggle: (open: boolean) => void;
  entryTasks: EntryTasks;
}>;

/** One chain: a line with its state and this week's action, and the plan itself when it is open. */
function PlanCard(props: PlanCardProps) {
  const { t } = useI18n();
  const { plan, open, onToggle } = props;
  const [draft, setDraft] = useState<ChainPlanRequest>({
    limitingBelief: plan.limitingBelief ?? '',
    counterStatement: plan.counterStatement ?? '',
    weekAction: plan.weekAction ?? '',
    status: plan.status,
  });
  // Read here and not in the form, so that closing and opening a plan offers nothing that is still in the fields.
  const unsaved = useFormDraft({ name: 'chain-plan', id: plan.chainKey, open: true, values: draft, onRestore: setDraft });
  const line = [unsaved.offered && t('You have unsaved text'), t(STATUS_LABELS[plan.status]), plan.weekAction].filter(Boolean).join(' · ');
  return (
    <Card variant={plan.focus ? 'elevation' : 'outlined'} data-testid={`chain-plan-${plan.chainKey}`}>
      {/* The card is the frame, so the line above a section is not needed. */}
      <CardContent sx={{ '& > .disclosure': { borderTop: 0, mt: 0, pt: 0 } }}>
        <Disclosure label={`${plan.number}. ${t(CHAIN_LABELS[plan.chainKey])}`} hint={line} open={open} onToggle={onToggle}>
          <Box className="field-full"><PlanForm {...props} draft={draft} setDraft={setDraft} unsaved={unsaved} /></Box>
        </Disclosure>
      </CardContent>
    </Card>
  );
}

function PlanForm({ plan, token, onSaved, entryTasks, draft, setDraft, unsaved }: PlanCardProps & {
  /** Kept by the card, so that closing it loses nothing. */
  draft: ChainPlanRequest;
  setDraft: (draft: ChainPlanRequest) => void;
  unsaved: FormDraft;
}) {
  const { t } = useI18n();
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  // What was just ticked, until the answer is there.
  const [ticked, setTicked] = useState<boolean | null>(null);
  const [showEarlier, setShowEarlier] = useState(false);
  const action = useRef<HTMLInputElement>(null);
  const earlier = plan.earlierWeeks ?? [];
  const actionSaved = Boolean(plan.weekAction) && draft.weekAction?.trim() === plan.weekAction;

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

  async function tick(id: number, done: boolean) {
    if (!token) return;
    setTicked(done);
    setError('');
    try {
      onSaved(await setWeekActionDone(token, id, done));
    } catch (failure) {
      setError(failed(t('This could not be saved.'), failure));
    } finally {
      setTicked(null);
    }
  }

  const useAgain = () => {
    setDraft({ ...draft, weekAction: plan.lastWeekAction ?? '' });
    action.current?.focus();
  };

  return (
    <Stack spacing={2}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 1 }}>
        {plan.focus && <Chip size="small" color="primary" label={t('Focus barrier')} />}
        {plan.score != null && <Chip size="small" variant="outlined" label={t('{strength} · {score} of {max}', { strength: strengthText(fullStrength(plan.score)), score: plan.score, max: 10 })} />}
      </Stack>
      <ChainChange chainKey={plan.chainKey} history={plan.scoreHistory ?? []} />
      {unsaved.offered && <DraftRestoreBar onRestore={unsaved.restore} onDiscard={unsaved.discard} />}
      <Prompted prompt={CHAIN_PROMPTS[plan.chainKey].limitingBelief}>
        {(hint) => (
          <TextField fullWidth multiline minRows={2} label={t('The limiting belief')} helperText={hint} value={draft.limitingBelief ?? ''}
            onChange={(event) => setDraft({ ...draft, limitingBelief: event.target.value })} slotProps={{ htmlInput: { maxLength: 1000 } }} />
        )}
      </Prompted>
      <Prompted prompt={CHAIN_PROMPTS[plan.chainKey].counterStatement}>
        {(hint) => (
          <TextField fullWidth multiline minRows={2} label={t('A truer statement')} helperText={hint} value={draft.counterStatement ?? ''}
            onChange={(event) => setDraft({ ...draft, counterStatement: event.target.value })} slotProps={{ htmlInput: { maxLength: 1000 } }} />
        )}
      </Prompted>
      <div>
        <Prompted prompt={CHAIN_PROMPTS[plan.chainKey].weekAction}>
          {(hint) => (
            <TextField fullWidth inputRef={action} value={draft.weekAction ?? ''} helperText={hint}
              label={plan.weekStart ? t("This week's action (Week of {date})", { date: formatDay(plan.weekStart) }) : t("This week's action")}
              onChange={(event) => setDraft({ ...draft, weekAction: event.target.value })} slotProps={{ htmlInput: { maxLength: 1000 } }} />
          )}
        </Prompted>
        {/* FR-107-17: only an action that is saved can be done, or go to the plan. */}
        {plan.weekActionId && actionSaved && (
          <FormControlLabel label={t('Done')} disabled={ticked !== null}
            control={<Checkbox checked={ticked ?? Boolean(plan.weekActionDone)} onChange={(event) => void tick(plan.weekActionId!, event.target.checked)} />} />
        )}
        {plan.weekActionId && (
          <AddToPlan kind="WEEK_ACTION" entryId={plan.weekActionId} text={actionSaved ? plan.weekAction : null} entryTasks={entryTasks}
            onBack={() => action.current?.focus()} />
        )}
        {!draft.weekAction?.trim() && plan.lastWeekAction && (
          <Stack direction="row" sx={{ alignItems: 'center', flexWrap: 'wrap', columnGap: 1 }}>
            <Typography variant="body2">{t('Last week: {action}', { action: plan.lastWeekAction })}</Typography>
            <Button variant="text" onClick={useAgain}>{t('Use again')}</Button>
          </Stack>
        )}
      </div>
      {earlier.length > 0 && (
        <Disclosure label={t('Earlier weeks ({count})', { count: earlier.length })} open={showEarlier} onToggle={setShowEarlier}>
          <Box component="ul" className="field-full" sx={{ m: 0, pl: 2.5 }}>
            {earlier.map((week) => (
              <li key={week.id}>
                <Typography variant="body2">
                  {t('Week of {date}: {action}', { date: formatDay(week.weekStart), action: week.actionText })} · {week.done ? t('Done') : t('Not done')}
                </Typography>
              </li>
            ))}
          </Box>
        </Disclosure>
      )}
      <TextField select label={t('Status')} value={draft.status} sx={{ maxWidth: 240 }}
        onChange={(event) => setDraft({ ...draft, status: event.target.value as ChainPlanStatus })}>
        {(Object.keys(STATUS_LABELS) as ChainPlanStatus[]).map((status) => (
          <MenuItem key={status} value={status}>{t(STATUS_LABELS[status])}</MenuItem>
        ))}
      </TextField>
      {plan.innerBlockers.length > 0 && (
        <div>
          <Typography variant="body2" color="text.secondary">{t('Inner blockers linked to this barrier')}</Typography>
          <ul style={{ margin: 0 }}>
            {plan.innerBlockers.map((blocker) => (
              <li key={blocker.id}><Typography variant="body2">{blocker.blocker}</Typography></li>
            ))}
          </ul>
        </div>
      )}
      {error && <Alert severity="error">{error}</Alert>}
      <Stack direction="row" spacing={2} sx={{ alignItems: 'center' }}>
        <Button onClick={() => void save()}>{t('Save plan')}</Button>
        {saved && <Typography variant="body2" role="status">{t('Saved.')}</Typography>}
      </Stack>
    </Stack>
  );
}

/** V69 (DC-FR-03, D-69-3): a field's prompt as its hint, and its example behind Show an example. */
function Prompted({ prompt, children }: Readonly<{ prompt: ChainPrompt; children: (hint: string) => ReactNode }>) {
  const { t } = useI18n();
  const [shown, setShown] = useState(false);
  const id = useId();
  return (
    <div>
      {children(t(prompt.prompt))}
      <Button variant="text" aria-expanded={shown} aria-controls={id} onClick={() => setShown((open) => !open)}>
        {shown ? t('Hide example') : t('Show an example')}
      </Button>
      <Typography id={id} variant="body2" color="text.secondary" hidden={!shown}>{t(prompt.example)}</Typography>
    </div>
  );
}
