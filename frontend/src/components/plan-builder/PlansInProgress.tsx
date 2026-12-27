import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Typography from '@mui/material/Typography';
import { useNavigate } from 'react-router';
import { formatDate } from '../../i18n/formatDate';
import { tr } from '../../i18n/translate';
import type { PlanDraftSummary, PlanStage } from '../../types/vision';
import { dayOfMoment } from '../../utils/localDate';
import { Button } from '../common/Button';
import { currentStage, STAGES } from './draftCore';

/** The stage's name in the builder; a draft of an unknown stage opens like any other. */
function stageLabel(stage: string): string {
  const label = STAGES.find((item) => item.id === currentStage(stage as PlanStage))?.label;
  return label ? tr(label) : '';
}

/**
 * V111 (FR-111-24): the plans that were started and not finished, with where each stands. Continue opens the builder
 * where the draft was left; Discard stays in the builder (FR-111-25). Only the first is the page's main button.
 */
export function PlansInProgress({ drafts }: Readonly<{ drafts: PlanDraftSummary[] }>) {
  const navigate = useNavigate();
  return (
    <Card component="section" aria-labelledby="plans-in-progress">
      <CardContent>
        <Typography id="plans-in-progress" variant="subtitle1" component="h2">{tr('Plans in progress')}</Typography>
        <Box component="ul" sx={{ m: 0, p: 0, listStyle: 'none' }}>
          {drafts.map((draft, index) => (
            <Box component="li" key={draft.dreamId} sx={{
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
              </Box>
              <Button variant={index === 0 ? 'primary' : 'secondary'} aria-label={tr('Continue: {title}', { title: draft.dreamTitle })}
                onClick={() => navigate(`/dreams/${draft.dreamId}/build`)}>{tr('Continue')}</Button>
            </Box>
          ))}
        </Box>
      </CardContent>
    </Card>
  );
}
