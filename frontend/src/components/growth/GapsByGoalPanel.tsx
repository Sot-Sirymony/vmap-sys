import { FormEvent, useCallback, useEffect, useState } from 'react';
import Alert from '@mui/material/Alert';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Link from '@mui/material/Link';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { Link as RouterLink } from 'react-router';
import { listGoals } from '../../api/goalApi';
import { archiveGoalGap, createGoalGap, listGoalGaps, updateGoalGap } from '../../api/growthApi';
import { listPartners } from '../../api/partnerApi';
import { useI18n } from '../../i18n/I18nContext';
import type { GapType, GoalGap } from '../../types/growth';
import type { Goal, Partner } from '../../types/vision';
import { PARTNER_STAGE_LABELS, partnerStage } from '../../utils/growthContent';
import { Button } from '../common/Button';
import { Loading } from '../common/Loading';

const GAP_TYPE_LABELS: Record<GapType, string> = { SKILL: 'Skill', RESOURCE: 'Resource' };

/**
 * V66 (GS-FR-20, GS-FR-21, BR-13): the By goal view of Strengths and Gaps.
 * Each goal of the dream lists its skill and resource gaps with where each
 * will come from; a gap with no source shows "Source needed". The partners
 * linked to the dream show their stage, what they bring and what I offer.
 */
export function GapsByGoalPanel({ token, dreamId }: { token: string; dreamId: number }) {
  const { t } = useI18n();
  const [goals, setGoals] = useState<Goal[] | null>(null);
  const [gaps, setGaps] = useState<GoalGap[]>([]);
  const [partners, setPartners] = useState<Partner[]>([]);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const [goalList, gapList, partnerList] = await Promise.all([listGoals(token), listGoalGaps(token), listPartners(token, 0, 200)]);
      const dreamGoals = goalList.filter((goal) => goal.dreamId === dreamId && !goal.archived);
      setGoals(dreamGoals);
      setGaps(gapList);
      const goalIds = new Set(dreamGoals.map((goal) => goal.id));
      setPartners(partnerList.content.filter((partner) => !partner.archived
        && (partner.relatedDreamId === dreamId || (partner.relatedGoalId != null && goalIds.has(partner.relatedGoalId)))));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : t('Unable to load the gaps.'));
    }
  }, [token, dreamId, t]);

  useEffect(() => {
    void load();
  }, [load]);

  if (error) return <Alert severity="error">{error}</Alert>;
  if (!goals) return <Loading />;

  return (
    <Stack spacing={2}>
      {goals.length === 0 && (
        <Alert severity="info">
          {t('This dream has no goals yet.')} <Link component={RouterLink} to="/goals">{t('Add goals')}</Link>
        </Alert>
      )}
      {goals.map((goal) => (
        <GoalGaps key={goal.id} token={token} goal={goal} gaps={gaps.filter((gap) => gap.goalId === goal.id)} onChange={() => void load()} />
      ))}
      <Card variant="outlined">
        <CardContent>
          <Typography variant="subtitle1" component="h2">{t('Partners for this dream')}</Typography>
          {partners.length === 0 ? (
            <Typography variant="body2" sx={{ mt: 1 }}>
              {t('No partner is linked to this dream yet.')} <Link component={RouterLink} to="/partners">{t('Go to Partners')}</Link>
            </Typography>
          ) : (
            <Stack component="ul" spacing={1} sx={{ pl: 2, mt: 1, mb: 0 }}>
              {partners.map((partner) => (
                <li key={partner.id}>
                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 0.5 }}>
                    <Link component={RouterLink} to={`/partners/${partner.id}`}>{partner.name}</Link>
                    <Chip size="small" label={t(PARTNER_STAGE_LABELS[partnerStage(partner.status)])} />
                  </Stack>
                  {(partner.brings || partner.iOffer) && (
                    <Typography variant="body2" color="text.secondary">
                      {partner.brings ? `${t('Brings')}: ${partner.brings}` : ''}
                      {partner.brings && partner.iOffer ? ' · ' : ''}
                      {partner.iOffer ? `${t('I offer')}: ${partner.iOffer}` : ''}
                    </Typography>
                  )}
                </li>
              ))}
            </Stack>
          )}
        </CardContent>
      </Card>
    </Stack>
  );
}

function GoalGaps({ token, goal, gaps, onChange }: { token: string; goal: Goal; gaps: GoalGap[]; onChange: () => void }) {
  const { t } = useI18n();
  const [adding, setAdding] = useState(false);
  const [gapType, setGapType] = useState<GapType>('SKILL');
  const [description, setDescription] = useState('');
  const [source, setSource] = useState('');
  const [error, setError] = useState('');

  async function add(event: FormEvent) {
    event.preventDefault();
    setError('');
    try {
      await createGoalGap(token, { goalId: goal.id, gapType, description: description.trim(), source: source.trim() || null });
      setDescription('');
      setSource('');
      setAdding(false);
      onChange();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : t('Unable to save.'));
    }
  }

  async function saveSource(gap: GoalGap, next: string) {
    if ((gap.source ?? '') === next.trim()) return;
    try {
      await updateGoalGap(token, gap.id, { goalId: gap.goalId, gapType: gap.gapType, description: gap.description, source: next.trim() || null });
      onChange();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : t('Unable to save.'));
    }
  }

  async function archive(gap: GoalGap) {
    await archiveGoalGap(token, gap.id);
    onChange();
  }

  return (
    <Card>
      <CardContent>
        <Typography variant="subtitle1" component="h2">{goal.title}</Typography>
        {gaps.length === 0 && <Typography variant="body2" color="text.secondary">{t('No gaps written for this goal.')}</Typography>}
        <Stack spacing={1.5} sx={{ mt: 1 }}>
          {gaps.map((gap) => (
            <Stack key={gap.id} direction={{ xs: 'column', md: 'row' }} spacing={1} sx={{ alignItems: { md: 'center' } }}>
              <Chip size="small" variant="outlined" label={t(GAP_TYPE_LABELS[gap.gapType])} />
              <Typography variant="body2" sx={{ flex: 1 }}>{gap.description}</Typography>
              {gap.sourceNeeded && <Chip size="small" color="warning" label={t('Source needed')} />}
              <TextField size="small" label={t('Source')} defaultValue={gap.source ?? ''}
                onBlur={(event) => void saveSource(gap, event.target.value)} slotProps={{ htmlInput: { maxLength: 500 } }} />
              <Button variant="text" onClick={() => void archive(gap)}>{t('Archive')}</Button>
            </Stack>
          ))}
        </Stack>
        {error && <Alert severity="error" sx={{ mt: 1 }}>{error}</Alert>}
        {adding ? (
          <Stack component="form" direction={{ xs: 'column', md: 'row' }} spacing={1} sx={{ mt: 2 }} onSubmit={(event) => void add(event)}>
            <TextField select size="small" label={t('Type')} value={gapType} onChange={(event) => setGapType(event.target.value as GapType)}
              sx={{ minWidth: 140 }}>
              {(Object.keys(GAP_TYPE_LABELS) as GapType[]).map((type) => <MenuItem key={type} value={type}>{t(GAP_TYPE_LABELS[type])}</MenuItem>)}
            </TextField>
            <TextField size="small" required label={t('What is missing')} value={description} sx={{ flex: 1 }}
              onChange={(event) => setDescription(event.target.value)} slotProps={{ htmlInput: { maxLength: 1000 } }} />
            <TextField size="small" label={t('Source')} value={source} onChange={(event) => setSource(event.target.value)}
              slotProps={{ htmlInput: { maxLength: 500 } }} />
            <Button type="submit" disabled={!description.trim()}>{t('Add')}</Button>
            <Button variant="secondary" onClick={() => setAdding(false)}>{t('Cancel')}</Button>
          </Stack>
        ) : (
          <Stack direction="row" sx={{ mt: 1 }}>
            <Button variant="text" onClick={() => setAdding(true)}>{t('Add a gap')}</Button>
          </Stack>
        )}
      </CardContent>
    </Card>
  );
}
