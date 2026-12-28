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
import { archiveGoalGap, createGoalGap, listGoalGaps, setGoalGapClosed, updateGoalGap } from '../../api/growthApi';
import { listHelpers } from '../../api/helperApi';
import { createPartner } from '../../api/partnerApi';
import { useToast } from '../../context/ToastContext';
import { listPartners } from '../../api/partnerApi';
import { useI18n } from '../../i18n/I18nContext';
import type { GapType, GoalGap, GoalGapRequest, ResourceType } from '../../types/growth';
import type { Goal, Helper, Partner } from '../../types/vision';
import { PARTNER_STAGE_LABELS, partnerStage } from '../../utils/growthContent';
import { Button } from '../common/Button';
import { Loading } from '../common/Loading';
import { useSaveNumber } from '../../hooks/useSaveNumber';

const GAP_TYPE_LABELS: Record<GapType, string> = { SKILL: 'Skill', RESOURCE: 'Resource' };
/** V68 GM-FR-06 (D-68-5). */
const RESOURCE_TYPE_LABELS: Record<ResourceType, string> = {
  MONEY: 'Money', TIME: 'Time', EQUIPMENT: 'Equipment', CONTACTS: 'Contacts', OTHER: 'Other',
};
type SourceKind = 'PARTNER' | 'HELPER' | 'TEXT';
const SOURCE_KIND_LABELS: Record<SourceKind, string> = { PARTNER: 'Partner', HELPER: 'Helper', TEXT: 'Text' };

function sourceKindOf(gap: GoalGap): SourceKind {
  if (gap.partnerId != null) return 'PARTNER';
  if (gap.helperId != null) return 'HELPER';
  return 'TEXT';
}

/** The gap as a request, with the given changes. One source at a time (BR-68-4). */
function requestOf(gap: GoalGap, changes: Partial<GoalGapRequest> = {}): GoalGapRequest {
  return {
    goalId: gap.goalId,
    gapType: gap.gapType,
    description: gap.description,
    source: gap.source ?? null,
    partnerId: gap.partnerId ?? null,
    helperId: gap.helperId ?? null,
    resourceType: gap.resourceType ?? '',
    ...changes,
  };
}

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
  // V68 GM-FR-04: every partner and helper can be a gap's source.
  const [allPartners, setAllPartners] = useState<Partner[]>([]);
  const [helpers, setHelpers] = useState<Helper[]>([]);
  const [resourceFilter, setResourceFilter] = useState<ResourceType | ''>('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const [goalList, gapList, partnerList, helperList] = await Promise.all([listGoals(token), listGoalGaps(token),
        listPartners(token, 0, 200), listHelpers(token, { size: 200 })]);
      setAllPartners(partnerList.content.filter((partner) => !partner.archived));
      setHelpers(helperList.content.filter((helper) => !helper.archived));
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
      {goals.length > 0 && (
        <TextField select size="small" label={t('Resource type')} value={resourceFilter} sx={{ maxWidth: 240 }}
          onChange={(event) => setResourceFilter(event.target.value as ResourceType | '')}>
          <MenuItem value="">{t('All gaps')}</MenuItem>
          {(Object.keys(RESOURCE_TYPE_LABELS) as ResourceType[]).map((type) => (
            <MenuItem key={type} value={type}>{t(RESOURCE_TYPE_LABELS[type])}</MenuItem>
          ))}
        </TextField>
      )}
      {goals.map((goal) => (
        <GoalGaps key={goal.id} token={token} goal={goal} partners={allPartners} helpers={helpers}
          gaps={gaps.filter((gap) => gap.goalId === goal.id && (!resourceFilter || gap.resourceType === resourceFilter))}
          onChange={() => void load()} />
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

type GapProps = { token: string; partners: Partner[]; helpers: Helper[]; onChange: () => void };

function GoalGaps({ token, goal, gaps, partners, helpers, onChange }: GapProps & { goal: Goal; gaps: GoalGap[] }) {
  const { t } = useI18n();
  const [adding, setAdding] = useState(false);
  const [gapType, setGapType] = useState<GapType>('SKILL');
  const [description, setDescription] = useState('');
  const [source, setSource] = useState('');
  const [resourceType, setResourceType] = useState<ResourceType | ''>('');
  const [error, setError] = useState('');
  const open = gaps.filter((gap) => !gap.closedAt);
  const closed = gaps.filter((gap) => gap.closedAt);

  async function add(event: FormEvent) {
    event.preventDefault();
    setError('');
    try {
      await createGoalGap(token, { goalId: goal.id, gapType, description: description.trim(), source: source.trim() || null,
        resourceType: gapType === 'RESOURCE' ? resourceType : '' });
      setDescription('');
      setSource('');
      setResourceType('');
      setAdding(false);
      onChange();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : t('Unable to save.'));
    }
  }

  return (
    <Card>
      <CardContent>
        <Typography variant="subtitle1" component="h2">{goal.title}</Typography>
        {open.length === 0 && <Typography variant="body2" color="text.secondary">{t('No gaps written for this goal.')}</Typography>}
        <Stack spacing={1.5} sx={{ mt: 1 }}>
          {open.map((gap) => (
            <GapRow key={gap.id} token={token} gap={gap} partners={partners} helpers={helpers} onChange={onChange} onError={setError} />
          ))}
        </Stack>
        {closed.length > 0 && (
          // V68 GM-FR-05: closed gaps, folded.
          <details>
            <summary>{t('Closed ({n})', { n: closed.length })}</summary>
            <Stack spacing={1} sx={{ mt: 1 }}>
              {closed.map((gap) => (
                <GapRow key={gap.id} token={token} gap={gap} partners={partners} helpers={helpers} onChange={onChange} onError={setError} />
              ))}
            </Stack>
          </details>
        )}
        {error && <Alert severity="error" sx={{ mt: 1 }}>{error}</Alert>}
        {adding ? (
          <Stack component="form" direction={{ xs: 'column', md: 'row' }} spacing={1} sx={{ mt: 2 }} onSubmit={(event) => void add(event)}>
            <TextField select size="small" label={t('Type')} value={gapType} onChange={(event) => setGapType(event.target.value as GapType)}
              sx={{ minWidth: 140 }}>
              {(Object.keys(GAP_TYPE_LABELS) as GapType[]).map((type) => <MenuItem key={type} value={type}>{t(GAP_TYPE_LABELS[type])}</MenuItem>)}
            </TextField>
            {gapType === 'RESOURCE' && (
              <TextField select size="small" label={t('Resource type (optional)')} value={resourceType} sx={{ minWidth: 180 }}
                onChange={(event) => setResourceType(event.target.value as ResourceType | '')}>
                <MenuItem value="">{t('None')}</MenuItem>
                {(Object.keys(RESOURCE_TYPE_LABELS) as ResourceType[]).map((type) => (
                  <MenuItem key={type} value={type}>{t(RESOURCE_TYPE_LABELS[type])}</MenuItem>
                ))}
              </TextField>
            )}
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

/**
 * V68 (GM-FR-04 to GM-FR-06): one gap. Its source is a partner, a helper or
 * text, one at a time; switching drops the old one, with Undo. Text can become
 * a new partner. A gap can be closed and reopened, and a resource gap has a type.
 */
function GapRow({ token, gap, partners, helpers, onChange, onError }: GapProps & { gap: GoalGap; onError: (message: string) => void }) {
  const { t } = useI18n();
  const { showToast } = useToast();
  const [kind, setKind] = useState<SourceKind>(sourceKindOf(gap));
  const [newPartnerName, setNewPartnerName] = useState<string | null>(null);

  async function save(changes: Partial<GoalGapRequest>, undoable = false) {
    onError('');
    try {
      await updateGoalGap(token, gap.id, requestOf(gap, changes));
      onChange();
      if (undoable) {
        showToast(t('Source changed.'), {
          action: { label: t('Undo'), onClick: () => void updateGoalGap(token, gap.id, requestOf(gap)).then(onChange) },
        });
      }
    } catch (failure) {
      onError(failure instanceof Error ? failure.message : t('Unable to save.'));
    }
  }

  // Choosing a partner or helper clears the other source (BR-68-4).
  function pick(next: SourceKind, id: number | null) {
    const hadSource = gap.partnerId != null || gap.helperId != null || Boolean(gap.source?.trim());
    void save({
      partnerId: next === 'PARTNER' ? id : null,
      helperId: next === 'HELPER' ? id : null,
      source: null,
    }, hadSource);
  }

  const saveNumber = useSaveNumber();

  async function addPartner() {
    if (!newPartnerName?.trim()) return;
    onError('');
    try {
      const partner = await createPartner(token, { name: newPartnerName.trim(), supportType: 'OTHER', status: 'TO_CONTACT' }, saveNumber.of());
      saveNumber.renew();
      await updateGoalGap(token, gap.id, requestOf(gap, { partnerId: partner.id, helperId: null, source: null }));
      setNewPartnerName(null);
      setKind('PARTNER');
      onChange();
    } catch (failure) {
      onError(failure instanceof Error ? failure.message : t('Unable to save.'));
    }
  }

  async function setClosed(closed: boolean) {
    onError('');
    try {
      await setGoalGapClosed(token, gap.id, closed);
      onChange();
    } catch (failure) {
      onError(failure instanceof Error ? failure.message : t('Unable to save.'));
    }
  }

  async function archive() {
    await archiveGoalGap(token, gap.id);
    onChange();
  }

  if (gap.closedAt) {
    return (
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
        <Chip size="small" variant="outlined" label={t(GAP_TYPE_LABELS[gap.gapType])} />
        <Typography variant="body2" sx={{ flex: 1 }}>{gap.description}</Typography>
        <Button variant="text" onClick={() => void setClosed(false)}>{t('Reopen')}</Button>
      </Stack>
    );
  }

  return (
    <Stack spacing={1}>
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={1} sx={{ alignItems: { md: 'center' } }}>
        <Chip size="small" variant="outlined" label={t(GAP_TYPE_LABELS[gap.gapType])} />
        {gap.resourceType && <Chip size="small" label={t(RESOURCE_TYPE_LABELS[gap.resourceType])} />}
        <Typography variant="body2" sx={{ flex: 1 }}>{gap.description}</Typography>
        {gap.sourceNeeded && <Chip size="small" color="warning" label={t('Source needed')} />}
        <Button variant="text" onClick={() => void setClosed(true)}>{t('Close gap')}</Button>
        <Button variant="text" onClick={() => void archive()}>{t('Archive')}</Button>
      </Stack>
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={1} sx={{ alignItems: { md: 'flex-start' } }}>
        <TextField select size="small" label={t('Source')} value={kind} sx={{ minWidth: 130 }}
          helperText={t('Who or what can fill this gap?')}
          onChange={(event) => setKind(event.target.value as SourceKind)}>
          {(Object.keys(SOURCE_KIND_LABELS) as SourceKind[]).map((value) => (
            <MenuItem key={value} value={value}>{t(SOURCE_KIND_LABELS[value])}</MenuItem>
          ))}
        </TextField>
        {kind === 'PARTNER' && (
          <TextField select size="small" label={t('Partner')} value={gap.partnerId ?? ''} sx={{ minWidth: 200 }}
            onChange={(event) => pick('PARTNER', event.target.value === '' ? null : Number(event.target.value))}>
            <MenuItem value="">{t('None')}</MenuItem>
            {partners.map((partner) => <MenuItem key={partner.id} value={partner.id}>{partner.name}</MenuItem>)}
          </TextField>
        )}
        {kind === 'HELPER' && (
          <TextField select size="small" label={t('Helper')} value={gap.helperId ?? ''} sx={{ minWidth: 200 }}
            onChange={(event) => pick('HELPER', event.target.value === '' ? null : Number(event.target.value))}>
            <MenuItem value="">{t('None')}</MenuItem>
            {helpers.map((helper) => <MenuItem key={helper.id} value={helper.id}>{helper.name}</MenuItem>)}
          </TextField>
        )}
        {kind === 'TEXT' && (
          <>
            <TextField size="small" label={t('Source text')} defaultValue={gap.source ?? ''} key={`text-${gap.source ?? ''}`}
              slotProps={{ htmlInput: { maxLength: 500 } }}
              onBlur={(event) => {
                const next = event.target.value.trim();
                if ((gap.source ?? '') !== next || gap.partnerId != null || gap.helperId != null) {
                  void save({ source: next || null, partnerId: null, helperId: null }, gap.partnerId != null || gap.helperId != null);
                }
              }} />
            {gap.source?.trim() && newPartnerName === null && (
              <Button variant="text" onClick={() => setNewPartnerName(gap.source ?? '')}>{t('Add as a new partner')}</Button>
            )}
          </>
        )}
        {gap.gapType === 'RESOURCE' && (
          <TextField select size="small" label={t('Resource type (optional)')} value={gap.resourceType ?? ''} sx={{ minWidth: 180 }}
            onChange={(event) => void save({ resourceType: event.target.value as ResourceType | '' })}>
            <MenuItem value="">{t('None')}</MenuItem>
            {(Object.keys(RESOURCE_TYPE_LABELS) as ResourceType[]).map((type) => (
              <MenuItem key={type} value={type}>{t(RESOURCE_TYPE_LABELS[type])}</MenuItem>
            ))}
          </TextField>
        )}
      </Stack>
      {newPartnerName !== null && (
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={1} component="section" aria-label={t('New partner')}>
          <TextField size="small" label={t('Name')} value={newPartnerName} onChange={(event) => setNewPartnerName(event.target.value)}
            helperText={t('Saved with the status To contact.')} slotProps={{ htmlInput: { maxLength: 200 } }} />
          <Button onClick={() => void addPartner()} disabled={!newPartnerName.trim()}>{t('Save partner')}</Button>
          <Button variant="secondary" onClick={() => setNewPartnerName(null)}>{t('Cancel')}</Button>
        </Stack>
      )}
    </Stack>
  );
}
