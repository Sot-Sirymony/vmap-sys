import { useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { tr } from '../../i18n/translate';
import type { DraftIssue, Dream, Goal, PlanDraftContent, VisionStep } from '../../types/vision';
import { SuggestionRating } from '../ai/SuggestionRating';
import { Button } from '../common/Button';
import { Loading } from '../common/Loading';
import { InnerBlockersNote } from '../inner-blockers/InnerBlockersNote';
import { AddSummary } from './AddSummary';
import { type DraftUpdate, applyAiFix, applyIssueFix, countNew } from './draftModel';
import { PlanTree } from './PlanTree';
import { Disclosure } from './parts';
import { type FixTarget, type Problem, locateKey } from './problems';
import { AiRow, IssueRow, PlaceList } from './ReviewIssues';
import { RULE_NAMES, aiProblems, byPlace } from './reviewList';
import type { AiReview } from './useAiReview';
import type { BeforeAdding } from './useBeforeAdding';
import type { RuleCheck } from './useRuleCheck';

type Props = Readonly<{
  content: PlanDraftContent;
  onChange: (update: DraftUpdate) => void;
  existingSteps: VisionStep[];
  existingGoals?: Goal[];
  dream: Dream;
  token: string;
  aiReady: boolean;
  check: RuleCheck;
  before: BeforeAdding;
  aiReview: AiReview;
  /** V53 (FR-53-05): opens the stage and goal of an item and focuses its field. */
  onOpen: (target: FixTarget) => void;
}>;

/**
 * Check and add. V31 (DC-FR-51 to DC-FR-58): the server's rules re-run after
 * each change and again when adding. V76 (FR-76-43 to FR-76-48): what the add
 * creates and changes, then one Before you add list: Needs fixing, Your call
 * and Ideas, by place. Add plan sits in the page's bottom bar.
 */
export function ReviewStage({
  content, onChange, existingSteps, existingGoals = [], dream, token, aiReady, check, before, aiReview, onOpen,
}: Props) {
  const total = countNew(content).total;
  const [ideasOpen, setIdeasOpen] = useState<boolean | null>(null);
  const place = (problems: Problem[]) => byPlace(content, dream.title, problems);
  const aiItems = aiProblems(content, aiReview.issues ?? []);
  const ideas = [...before.ideas, ...aiItems];
  const quickFix = (issue: DraftIssue) => onChange((draft) => applyIssueFix(draft, issue));
  const clear = before.fixing.length === 0 && before.calls.length === 0;
  const waiting = total > 0 && !check.current && !check.error;

  const row = (problem: Problem) => (
    <IssueRow key={problem.id} problem={problem} isNew={before.isNew(problem)} onFix={quickFix} onOpen={() => onOpen(problem.target)}
      keep={problem.level === 'warning' ? { done: before.isDone(problem), toggle: () => before.toggle(problem) } : undefined} />
  );

  return (
    <Stack spacing={2}>
      <InnerBlockersNote token={token} dreamId={dream.id} />
      {total === 0 && <Typography variant="body1">{tr('Nothing new to add yet.')}</Typography>}
      {/* FR-76-48: the last answer stays, greyed, while the check runs again. */}
      {check.preview && (
        <Stack spacing={2} className={waiting ? 'plan-check-stale' : undefined}>
          <AddSummary preview={check.preview} rhythm={content.reviewRhythm} onOpen={(target) => onOpen({ goalKey: locateKey(content, target.itemKey).goalKey, ...target })} />
        </Stack>
      )}
      {total > 0 && (
        <Disclosure label={tr('See the whole plan')}>
          <PlanTree content={content} dream={dream} existingGoals={existingGoals} existingSteps={existingSteps} />
        </Disclosure>
      )}

      {total > 0 && (
        <Stack component="section" aria-labelledby="pb-before" spacing={2}>
          <Box>
            <Typography id="pb-before" variant="subtitle1" component="h3" sx={{ fontWeight: 600 }}>{tr('Before you add')}</Typography>
            <Box role="status">
              {waiting && <Typography variant="body2" color="text.secondary">{tr('Checking…')}</Typography>}
              {check.error && (
                <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
                  <Typography variant="body2" color="error">{tr('Could not check your plan.')}</Typography>
                  <Button variant="text" onClick={check.retry}>{tr('Try again')}</Button>
                </Box>
              )}
            </Box>
          </Box>

          <Stack spacing={2} className={waiting ? 'plan-check-stale' : undefined}>
            {before.fixing.length > 0 && (
              <Group id="pb-needs-fixing" title={tr('Needs fixing ({count})', { count: before.fixing.length })}>
                <PlaceList places={place(before.fixing)} row={row} />
              </Group>
            )}
            {before.calls.length > 0 && (
              <Group id="pb-your-call" title={tr('Your call ({count})', { count: before.calls.length })}>
                <PlaceList places={place(before.calls)} row={row} />
              </Group>
            )}
            {clear && check.report && (
              <Box>
                <Typography variant="body2">{tr('Everything checks out.')}</Typography>
                <Disclosure label={tr('See the checks')}>
                  <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
                    {Object.entries(RULE_NAMES).map(([rule, name]) => (
                      <Typography component="li" variant="body2" key={rule}>{`${tr(name)} (${rule})`}</Typography>
                    ))}
                  </Box>
                </Disclosure>
              </Box>
            )}
            {ideas.length > 0 && (
              <Disclosure label={tr('Ideas ({count})', { count: ideas.length })} open={ideasOpen ?? aiItems.length > 0} onToggle={setIdeasOpen}>
                <PlaceList places={place(ideas)} row={(problem) => (problem.issue?.fromAi ? (
                  <AiRow key={problem.id} problem={problem} review={aiReview} aiReady={aiReady} onOpen={() => onOpen(problem.target)}
                    onApply={(proposal) => onChange((draft) => applyAiFix(draft, proposal))} />
                ) : row(problem))} />
              </Disclosure>
            )}
          </Stack>

          <AskAi aiReady={aiReady} token={token} review={aiReview} onAsk={() => {
            setIdeasOpen(null);
            void aiReview.ask();
          }} />
        </Stack>
      )}
    </Stack>
  );
}

function Group({ id, title, children }: Readonly<{ id: string; title: string; children: React.ReactNode }>) {
  return (
    <Box component="section" aria-labelledby={id} sx={{ display: 'grid', gap: 1.5 }}>
      <Typography id={id} variant="subtitle2" component="h4" tabIndex={-1} sx={{ m: 0, scrollMarginTop: 80 }}>{title}</Typography>
      {children}
    </Box>
  );
}

/** FR-76-45: the AI review, on a tap only. */
function AskAi({ aiReady, token, review, onAsk }: Readonly<{ aiReady: boolean; token: string; review: AiReview; onAsk: () => void }>) {
  if (!aiReady) {
    return <Typography variant="body2" color="text.secondary">{tr('AI review is off. The plan check still applies.')}</Typography>;
  }
  return (
    <Box sx={{ display: 'grid', gap: 1, justifyItems: 'start' }}>
      <Button variant="secondary" disabled={review.busy !== null} onClick={onAsk}>
        {review.asked ? tr('Ask AI to look again') : tr('Ask AI to look')}
      </Button>
      {review.busy === 'check' && <Loading />}
      {review.error && <Alert severity="error">{review.error}</Alert>}
      <Box role="status">
        {review.unavailable && (
          <Typography variant="body2" color="text.secondary">{tr('The AI review was not available. The plan check still applies.')}</Typography>
        )}
        {review.issues?.length === 0 && <Typography variant="body2">{tr('AI has no more ideas for this plan.')}</Typography>}
      </Box>
      {review.requestId != null && <SuggestionRating key={review.requestId} token={token} requestId={review.requestId} />}
    </Box>
  );
}
