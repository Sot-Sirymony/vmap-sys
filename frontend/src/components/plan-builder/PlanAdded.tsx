import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import MuiButton from '@mui/material/Button';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Link as RouterLink } from 'react-router';
import { tr } from '../../i18n/translate';
import type { PlanAddResult } from '../../types/vision';
import { Button } from '../common/Button';
import { PutFirstTaskButton } from '../today/PutFirstTaskButton';
import { UndoPlanButton } from './UndoLastAdd';
import { type NewContact, NewContactsOutreach } from './NewContactsOutreach';

/**
 * V53 (FR-53-19, BR-53-14): after Add plan, what was added, Undo (V76:
 * for 7 days), and the next useful steps one tap away. Build more starts an empty
 * draft at Goals.
 *
 * V71 (FR-71-06, Q-71-04): Put my first task on Today is the primary next
 * step; the vision map link becomes a secondary one.
 */
export function PlanAdded({ result, goalTitles, dreamId, dreamTitle, newContacts, aiReady, token, language, coachDream, onUndone, onBuildMore }: {
  result: PlanAddResult;
  goalTitles: string[];
  dreamId: number;
  dreamTitle: string;
  newContacts: NewContact[];
  aiReady: boolean;
  token: string;
  language: string;
  /** V76 (FR-76-53): the Dream Coach made the dream for this plan. */
  coachDream: boolean;
  onUndone: (dreamToo: boolean) => void;
  onBuildMore: () => void;
}) {
  const [writing, setWriting] = useState(false);
  const [undoError, setUndoError] = useState('');
  return (
    <Stack spacing={2} component="section" aria-labelledby="pb-added-title">
      <Typography id="pb-added-title" variant="h6" component="h3" tabIndex={-1}>{tr('Plan added')}</Typography>
      <Typography variant="body2" role="status">
        {tr('Added {goals} goal(s), {steps} step(s) and {tasks} task(s).', {
          goals: result.goalIds.length, steps: result.stepIds.length, tasks: result.taskIds?.length ?? 0,
        })}
      </Typography>
      {goalTitles.length > 0 && (
        <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
          {goalTitles.map((title, index) => <Typography component="li" variant="body2" key={`${title}-${index}`}>{title}</Typography>)}
        </Box>
      )}
      <Box>
        <UndoPlanButton dreamId={dreamId} dreamTitle={dreamTitle} coachDream={coachDream} token={token} onUndone={onUndone} onError={setUndoError} />
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
          {tr("Undo archives what was just added. You can undo for 7 days, here or on the dream's page.")}
        </Typography>
        {undoError && <Alert severity="error" sx={{ mt: 1 }}>{undoError}</Alert>}
      </Box>
      <Box component="nav" aria-label={tr('Next steps')} sx={{ display: 'grid', gap: 1 }}>
        <Typography variant="subtitle2" component="h4">{tr('Next steps')}</Typography>
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          <PutFirstTaskButton token={token} dreamId={dreamId} refreshKey={`${result.taskIds?.length ?? 0}`} />
          <MuiButton variant="outlined" size="small" component={RouterLink} to={`/dreams/${dreamId}`}>{tr('See it on the vision map')}</MuiButton>
          <MuiButton variant="outlined" size="small" component={RouterLink} to={`/plan?dreamId=${dreamId}`}>{tr('Open the plan checklist')}</MuiButton>
          {newContacts.length > 0 && (aiReady ? (
            <Button variant="secondary" aria-expanded={writing} onClick={() => setWriting(!writing)}>
              {tr('Write to new contacts ({count})', { count: newContacts.length })}
            </Button>
          ) : (
            <MuiButton variant="outlined" size="small" component={RouterLink} to="/partners">
              {tr('Write to new contacts ({count})', { count: newContacts.length })}
            </MuiButton>
          ))}
          <Button variant="text" onClick={onBuildMore}>{tr('Build more')}</Button>
        </Box>
        {writing && (
          <NewContactsOutreach contacts={newContacts} dreamId={dreamId} dreamTitle={dreamTitle} token={token} language={language} />
        )}
        {!aiReady && newContacts.length > 0 && (
          <Typography variant="caption" color="text.secondary">
            {tr('Your new contacts are on the')} <Link component={RouterLink} to="/partners">{tr('Partners page')}</Link>.
          </Typography>
        )}
      </Box>
    </Stack>
  );
}
