import type { ReactNode } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { formatDate } from '../../i18n/formatDate';
import { tr } from '../../i18n/translate';
import type { DraftFix, DraftIssue } from '../../types/vision';
import { Button } from '../common/Button';
import { Loading } from '../common/Loading';
import { STAGES } from './draftModel';
import { Disclosure } from './parts';
import type { Problem } from './problems';
import { type Place, RULE_NAMES, aiId } from './reviewList';
import type { AiReview } from './useAiReview';

const day = (value: string) => formatDate(new Date(`${value}T00:00:00`), { year: true });

/** The proposed change in words, or null when Claude had none. */
function describeChange(proposal: DraftFix) {
  if (proposal.newStepTitle) {
    return tr('Add the step "{step}"', { step: proposal.newStepTitle })
      + (proposal.newStepTargetDate ? ` · ${day(proposal.newStepTargetDate)}` : '');
  }
  if (proposal.title) {
    return tr('Rename to "{title}"', { title: proposal.title });
  }
  return proposal.targetDate ? tr('Move to {date}', { date: day(proposal.targetDate) }) : null;
}

/** A one-click fix that changes the draft in place; opening a stage is Show me's job. */
export function fixLabel(issue?: DraftIssue) {
  switch (issue?.fixAction) {
    case 'SET_OWNER_ME': return tr('Make it mine');
    case 'SET_DATE': return issue.fixValue ? tr('Use {date}', { date: day(issue.fixValue) }) : null;
    case 'SET_PRIORITY': return tr('Use Medium');
    case 'APPROVE': return tr('Approve');
    default: return null;
  }
}

/** FR-76-46: an idea says what its button does. */
export function openLabel(problem: Problem) {
  switch (problem.issue?.kind) {
    case 'GAP_NO_HELPER': return tr('Add a helper');
    case 'WEEKS_TOO_FULL': return tr('Make it fit');
    default: return problem.level === 'info' && problem.stage === 'WHEN' ? tr('See them') : tr('Show me');
  }
}

/** One group of the list, its items under the place they belong to (FR-76-45). */
export function PlaceList({ places, row }: Readonly<{ places: Place[]; row: (problem: Problem) => ReactNode }>) {
  return places.map((place) => (
    <Box key={place.key} component="section" aria-label={place.title} sx={{ display: 'grid', gap: 1 }}>
      <Typography variant="body2" component="h5" color="text.secondary" sx={{ m: 0, overflowWrap: 'anywhere' }}>{place.title}</Typography>
      <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gap: 1.5 }}>{place.items.map(row)}</Box>
    </Box>
  ));
}

/** One item: what is wrong, what can be done about it, and its rule under Details. */
export function IssueRow({ problem, isNew, onOpen, onFix, keep }: Readonly<{
  problem: Problem;
  /** FR-76-49: found by the server's last check while adding. */
  isNew?: boolean;
  onOpen: () => void;
  onFix: (issue: DraftIssue) => void;
  keep?: { done: boolean; toggle: () => void };
}>) {
  const { issue } = problem;
  const fix = fixLabel(issue);
  const stage = tr(STAGES.find((item) => item.id === problem.stage)?.label ?? '');
  const name = problem.title || tr(problem.message, problem.values);
  return (
    <Box component="li" id={`pb-item-${problem.id}`} sx={{ display: 'grid', gap: 0.5,
      ...(isNew && { outline: 2, outlineColor: 'warning.main', outlineOffset: 4, borderRadius: 'var(--style-radius-control)' }) }}>
      <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>
        {isNew && <Chip size="small" color="warning" variant="outlined" label={tr('New')} sx={{ mr: 0.5 }} />}
        {problem.title ? <strong>{`${problem.title}: `}</strong> : null}{tr(problem.message, problem.values)}
      </Typography>
      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
        {fix && issue && <Button variant="secondary" onClick={() => onFix(issue)} aria-label={`${fix}: ${name}`}>{fix}</Button>}
        {problem.stage !== 'REVIEW' && <Button variant="secondary" onClick={onOpen} aria-label={`${openLabel(problem)}: ${name}`}>{openLabel(problem)}</Button>}
        {keep && (
          <Button variant={keep.done ? 'text' : 'secondary'} aria-pressed={keep.done} onClick={keep.toggle}
            aria-label={`${keep.done ? tr('Kept as is') : tr('Keep as is')}: ${name}`}>
            {keep.done ? tr('Kept as is') : tr('Keep as is')}
          </Button>
        )}
      </Box>
      <Disclosure label={tr('Details')}>
        <Typography variant="caption" color="text.secondary">
          {[stage, issue?.rule, issue?.rule && tr(RULE_NAMES[issue.rule])].filter(Boolean).join(' · ')}
          {issue?.fix ? ` · ${tr(issue.fix)}` : ''}
        </Typography>
      </Disclosure>
    </Box>
  );
}

/** One AI item: marked, never blocking, with a proposal the user applies or not (PB-FR-29). */
export function AiRow({ problem, review, aiReady, onOpen, onApply }: Readonly<{
  problem: Problem;
  review: AiReview;
  aiReady: boolean;
  onOpen: () => void;
  onApply: (proposal: DraftFix) => void;
}>) {
  const issue = problem.issue as DraftIssue;
  const id = aiId(issue);
  const proposal = review.proposals[id];
  const name = problem.title || tr('Untitled');
  return (
    <Box component="li" sx={{ display: 'grid', gap: 0.5 }}>
      <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>
        <Chip size="small" variant="outlined" label={tr('AI suggestion')} sx={{ mr: 0.5 }} />
        <strong>{`${name}: `}</strong>{issue.problem}
      </Typography>
      {issue.fix && <Typography variant="body2" color="text.secondary">{issue.fix}</Typography>}
      {!proposal && (
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          {issue.fixAction === 'FIX_WITH_AI' && (
            <Button variant="secondary" disabled={review.busy !== null || !aiReady} onClick={() => void review.fix(issue)}
              aria-label={`${tr('Fix with AI')}: ${name}`}>{tr('Fix with AI')}</Button>
          )}
          <Button variant="secondary" onClick={onOpen} aria-label={`${tr('Show me')}: ${name}`}>{tr('Show me')}</Button>
          <Button variant="text" onClick={() => review.dismiss(issue)} aria-label={`${tr('Dismiss')}: ${name}`}>{tr('Dismiss')}</Button>
        </Box>
      )}
      {review.busy === id && <Loading />}
      {proposal && <Proposal proposal={proposal} onApply={() => { onApply(proposal); review.dismiss(issue); }} onDismiss={() => review.dismiss(issue)} />}
    </Box>
  );
}

function Proposal({ proposal, onApply, onDismiss }: Readonly<{ proposal: DraftFix; onApply: () => void; onDismiss: () => void }>) {
  const change = describeChange(proposal);
  if (!change) {
    return <Typography variant="body2">{tr('No change to suggest. Edit it yourself.')}</Typography>;
  }
  return (
    <Alert severity="info" icon={false}>
      <Stack spacing={0.5}>
        <Typography variant="body2" sx={{ fontWeight: 600 }}>{change}</Typography>
        {proposal.note && <Typography variant="body2">{proposal.note}</Typography>}
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button variant="secondary" onClick={onApply}>{tr('Apply to my draft')}</Button>
          <Button variant="text" onClick={onDismiss}>{tr('Keep mine')}</Button>
        </Box>
      </Stack>
    </Alert>
  );
}
