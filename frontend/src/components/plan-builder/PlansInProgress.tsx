import { useState } from 'react';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Typography from '@mui/material/Typography';
import { useNavigate } from 'react-router';
import { keepPlanDraft } from '../../api/aiPlanApi';
import { formatDate, shortDate } from '../../i18n/formatDate';
import { tr } from '../../i18n/translate';
import type { PlanDraftSummary, PlanStage } from '../../types/vision';
import { dayOfMoment } from '../../utils/localDate';
import { Button } from '../common/Button';
import { ErrorMessage } from '../common/ErrorMessage';
import { currentStage, STAGES } from './draftCore';

/** V113 (FR-113-03): from this many days before the end, the row says that the draft will go, and offers Keep it. */
const LAST_DAYS = 14;
const DAY = 24 * 3600 * 1000;

const isEnding = (draft: PlanDraftSummary) => new Date(draft.expiresAt).getTime() - Date.now() <= LAST_DAYS * DAY;

/** The stage's name in the builder; a draft of an unknown stage opens like any other. */
function stageLabel(stage: string): string {
  const label = STAGES.find((item) => item.id === currentStage(stage as PlanStage))?.label;
  return label ? tr(label) : '';
}

/**
 * V111 (FR-111-24): the plans that were started and not finished, with where each stands. Continue opens the builder
 * where the draft was left; Discard stays in the builder (FR-111-25). Only the first is the page's main button.
 * V113 (FR-113-02, FR-113-03): each says until when it is kept, and Keep it moves that day.
 */
export function PlansInProgress({ token, drafts, onKept }: Readonly<{
  token: string;
  drafts: PlanDraftSummary[];
  onKept: (dreamId: number, expiresAt: string) => void;
}>) {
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
      setKept(tr('"{dream}" is kept until {date}.', { dream: draft.dreamTitle, date: shortDate(saved.expiresAt) }));
      // The button is gone, so the focus goes to the one beside it.
      document.getElementById(`continue-plan-${draft.dreamId}`)?.focus();
    } catch (failure) {
      setFailed({ dreamId: draft.dreamId, message: failure instanceof Error ? tr(failure.message) : tr('This plan could not be kept. Try again.') });
    } finally {
      setBusy(null);
    }
  }

  return (
    <Card component="section" aria-labelledby="plans-in-progress">
      <CardContent>
        <Typography id="plans-in-progress" variant="subtitle1" component="h2">{tr('Plans in progress')}</Typography>
        <Box component="ul" sx={{ m: 0, p: 0, listStyle: 'none' }}>
          {drafts.map((draft, index) => {
            const ending = isEnding(draft);
            return (
              <Box component="li" key={draft.dreamId} data-testid="plan-in-progress" sx={{
                display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap', py: 1, borderTop: index ? 1 : 0, borderColor: 'divider',
              }}>
                <Box sx={{ flex: '1 1 220px', minWidth: 0 }}>
                  <Typography variant="body1" component="h3" sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>
                    {draft.dreamTitle} {draft.currentDream && <Chip size="small" variant="outlined" label={tr('Current dream')} />}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {[
                      stageLabel(draft.stage),
                      draft.newItems === 1 ? tr('1 new item') : tr('{count} new items', { count: draft.newItems }),
                      tr('Last changed {date}', { date: formatDate(new Date(`${dayOfMoment(draft.updatedAt)}T00:00:00`)) }),
                    ].filter(Boolean).join(' · ')}
                  </Typography>
                  <Typography variant="body2" sx={{ color: ending ? 'var(--tint-warning-fg)' : 'text.secondary' }}>
                    {tr(ending ? 'Will be deleted on {date}' : 'Kept until {date}', { date: shortDate(draft.expiresAt) })}
                  </Typography>
                </Box>
                <Button id={`continue-plan-${draft.dreamId}`} variant={index === 0 ? 'primary' : 'secondary'}
                  aria-label={tr('Continue: {title}', { title: draft.dreamTitle })}
                  onClick={() => navigate(`/dreams/${draft.dreamId}/build`)}>{tr('Continue')}</Button>
                {ending && (
                  <Button variant="secondary" busy={busy === draft.dreamId} aria-label={tr('Keep it: {dream}', { dream: draft.dreamTitle })}
                    onClick={() => void keep(draft)}>{tr('Keep it')}</Button>
                )}
                {failed?.dreamId === draft.dreamId && <Box sx={{ flexBasis: '100%' }}><ErrorMessage message={failed.message} /></Box>}
              </Box>
            );
          })}
        </Box>
        <Typography role="status" variant="body2" color="text.secondary">{kept}</Typography>
      </CardContent>
    </Card>
  );
}
