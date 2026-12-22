import { type ReactNode, useState } from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { checkPlanDraft, fixPlanDraft } from '../../api/aiPlanApi';
import type { RuleCheck } from './useRuleCheck';
import { formatDate } from '../../i18n/formatDate';
import { tr } from '../../i18n/translate';
import type {
  DraftCheck, DraftFix, DraftIssue, Dream, Goal, PlanDraftContent, PlanRule, ReviewRhythmChoice, VisionStep, Weekday,
} from '../../types/vision';
import { workStatusLabels } from '../../utils/enumLabels';
import { Button } from '../common/Button';
import { Loading } from '../common/Loading';
import { SuggestionRating } from '../ai/SuggestionRating';
import { InnerBlockersNote } from '../inner-blockers/InnerBlockersNote';
import { type DraftUpdate, LAST_DAY, STAGES, acceptedGaps, applyAiFix, applyIssueFix, countNew } from './draftModel';
import { Disclosure } from './parts';
import type { Problem } from './problems';
import { gapLine } from './StepNeeds';

type Props = {
  content: PlanDraftContent;
  onChange: (update: DraftUpdate) => void;
  existingSteps: VisionStep[];
  busy: boolean;
  /** V53 (FR-53-05): opens the stage and goal of a problem and focuses its field. */
  onShowMe: (problem: Problem) => void;
  // V31 (DC-FR-53, DC-FR-56): the SHOULD rules the participant accepted go with the save.
  onAdd: (acceptedShould: PlanRule[]) => void;
  // V11 Phase 6.
  dreamId: number;
  token: string;
  language: string;
  aiReady: boolean;
  saveDraft: () => Promise<void>;
  /** V53: the page's rule check and every problem in the draft. */
  check: RuleCheck;
  problems: Problem[];
  // V31 v1 step 3 (DC-FR-51): the dream and its saved goals, for the plan tree.
  dream?: Dream;
  existingGoals?: Goal[];
};

/** V53 (FR-53-16): what Add plan will add, in one line. */
export function summary(counts: ReturnType<typeof countNew>) {
  if (counts.total === 0) {
    return tr('Nothing new to add yet.');
  }
  const parts = [
    tr('{count} goal(s)', { count: counts.goals }),
    tr('{count} step(s)', { count: counts.steps }),
    tr('{count} task(s)', { count: counts.tasks }),
    counts.gaps ? tr('{count} gap(s)', { count: counts.gaps }) : null,
    counts.helpers ? tr('{count} helper(s)', { count: counts.helpers }) : null,
    counts.risks ? tr('{count} risk(s)', { count: counts.risks }) : null,
  ].filter((part): part is string => part !== null);
  return tr('Ready to add: {list}', { list: parts.join(', ') });
}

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

const day = (value: string) => formatDate(new Date(`${value}T00:00:00`), { year: true });

/** V31 (section 5.1): what each rule checks, in plain words. */
export const RULE_NAMES: Record<PlanRule, string> = {
  'R-01': 'Every item is in the right place',
  'R-02': 'The dream and goals are clear and measurable',
  'R-03': 'Steps and tasks are complete',
  'R-04': 'Dates fit together',
  'R-05': 'Blockers are in the right place',
  'R-06': 'Gaps point to the right kind of helper',
  'R-07': 'Every suggested detail is confirmed by you',
  'R-08': 'The check is up to date',
};

/** A one-click fix that changes the draft in place; opening a stage is Show me's job. */
export function fixLabel(issue: DraftIssue) {
  switch (issue.fixAction) {
    case 'SET_OWNER_ME': return tr('Make it mine');
    case 'SET_DATE': return issue.fixValue ? tr('Use {date}', { date: day(issue.fixValue) }) : null;
    case 'SET_PRIORITY': return tr('Use Medium');
    case 'APPROVE': return tr('Approve');
    default: return null;
  }
}

/**
 * Stage 6, Check and add. V31 (DC-FR-51 to DC-FR-58): the rules R-01 to R-08
 * re-run on the server, without AI, after each change; MUST fails block
 * adding, SHOULD fails need accepting, and the server checks again when
 * adding. V53 (FR-53-16): a summary first, then Must fix (with Show me), Worth
 * a look (Accept, or Accept all), advice folded, then Add plan. The rule
 * numbers stay in each item's details line.
 */
export function ReviewStage({
  content, onChange, existingSteps, busy, onShowMe, onAdd, dreamId, token, language, aiReady, saveDraft, check, problems, dream,
  existingGoals = [],
}: Props) {
  const counts = countNew(content);
  const [accepted, setAccepted] = useState<string[]>([]);
  const errors = problems.filter((problem) => problem.level === 'error');
  const warnings = problems.filter((problem) => problem.level === 'warning');
  const advice = problems.filter((problem) => problem.level === 'info');
  const open = warnings.filter((problem) => !accepted.includes(problem.id));
  // A rule counts as accepted when each of its Worth a look items is.
  const acceptedRules = [...new Set(warnings.map((problem) => problem.issue?.rule).filter((rule): rule is PlanRule => !!rule))]
    .filter((rule) => warnings.filter((problem) => problem.issue?.rule === rule).every((problem) => accepted.includes(problem.id)));
  const canSave = !busy && counts.total > 0 && check.current && errors.length === 0 && open.length === 0;

  function quickFix(issue: DraftIssue) {
    onChange((draft) => applyIssueFix(draft, issue));
  }

  return (
    <Stack spacing={2}>
      <Typography variant="body1" sx={{ fontWeight: 600 }}>{summary(counts)}</Typography>
      <InnerBlockersNote token={token} dreamId={dreamId} />
      {counts.total > 0 && (
        <Disclosure label={tr('See the whole plan')}>
          <PlanTree content={content} dream={dream} existingGoals={existingGoals} existingSteps={existingSteps} />
        </Disclosure>
      )}
      {counts.total > 0 && (check.checking || !check.current) && !check.error && (
        <Typography variant="caption" color="text.secondary" aria-live="polite">{tr('Checking…')}</Typography>
      )}
      {check.error && <Alert severity="error">{check.error}</Alert>}

      {counts.total > 0 && (
        <ProblemSection title={tr('Must fix ({count})', { count: errors.length })} empty={tr('Nothing to fix.')} color="error.main">
          {errors.map((problem) => (
            <ProblemRow key={problem.id} problem={problem} onShowMe={() => onShowMe(problem)}
              fix={problem.issue && fixLabel(problem.issue) ? { label: fixLabel(problem.issue) as string, run: () => quickFix(problem.issue as DraftIssue) } : null} />
          ))}
        </ProblemSection>
      )}

      {warnings.length > 0 && (
        <ProblemSection title={tr('Worth a look ({count})', { count: warnings.length })} color="warning.main"
          action={open.length > 1 ? (
            <Button variant="secondary" onClick={() => setAccepted((list) => [...new Set([...list, ...warnings.map((problem) => problem.id)])])}>
              {tr('Accept all')}
            </Button>
          ) : undefined}>
          {warnings.map((problem) => {
            const done = accepted.includes(problem.id);
            return (
              <ProblemRow key={problem.id} problem={problem} onShowMe={() => onShowMe(problem)}
                fix={problem.issue && fixLabel(problem.issue) ? { label: fixLabel(problem.issue) as string, run: () => quickFix(problem.issue as DraftIssue) } : null}
                accept={{ done, toggle: () => setAccepted((list) => (done ? list.filter((id) => id !== problem.id) : [...list, problem.id])) }} />
            );
          })}
        </ProblemSection>
      )}

      {advice.length > 0 && (
        <Disclosure label={tr('Advice ({count})', { count: advice.length })}>
          <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
            {advice.map((problem) => (
              <Typography component="li" variant="body2" key={problem.id}>
                {problem.title ? `${problem.title}: ` : ''}{tr(problem.message, problem.values)}
              </Typography>
            ))}
          </Box>
        </Disclosure>
      )}

      {counts.total > 0 && (
        <DraftChecker dreamId={dreamId} token={token} language={language} aiReady={aiReady} saveDraft={saveDraft}
          onChange={onChange} />
      )}

      <Box>
        <Button disabled={!canSave} onClick={() => onAdd(acceptedRules)}>{tr('Add plan')}</Button>
      </Box>
      <Typography variant="caption" color="text.secondary">
        {errors.length > 0 || open.length > 0
          ? tr('Fix each Must fix item, and accept or fix each Worth a look item, to add your plan.')
          : tr('Everything is added together, or nothing is. You can undo right after.')}
      </Typography>
    </Stack>
  );
}

function ProblemSection({ title, empty, color, action, children }: {
  title: string;
  empty?: string;
  color: string;
  action?: ReactNode;
  children: ReactNode[];
}) {
  return (
    <Box component="section" aria-label={title} sx={{ display: 'grid', gap: 1 }}>
      <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
        <Typography variant="subtitle2" component="h3" sx={{ color }}>{title}</Typography>
        {action}
      </Box>
      {children.length === 0 && empty && <Alert severity="success">{empty}</Alert>}
      {children.length > 0 && <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gap: 1 }}>{children}</Box>}
    </Box>
  );
}

/** One problem: what is wrong, the rule it comes from, Show me and any one-click fix. */
function ProblemRow({ problem, onShowMe, fix, accept }: {
  problem: Problem;
  onShowMe: () => void;
  fix?: { label: string; run: () => void } | null;
  accept?: { done: boolean; toggle: () => void };
}) {
  const rule = problem.issue?.rule;
  const color = problem.level === 'error' ? 'error.main' : 'warning.main';
  return (
    <Box component="li" sx={{ borderLeft: 3, borderColor: accept?.done ? 'success.main' : color, pl: 1.5, display: 'grid', gap: 0.5 }}>
      <Typography variant="body2">
        {problem.title ? <strong>{`${problem.title}: `}</strong> : null}{tr(problem.message, problem.values)}
      </Typography>
      <Typography variant="caption" color="text.secondary">
        {tr(STAGES.find((item) => item.id === problem.stage)?.label ?? '')}
        {rule ? ` · ${rule} · ${tr(RULE_NAMES[rule])}` : ''}
      </Typography>
      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
        {problem.stage !== 'REVIEW' && <Button variant="secondary" onClick={onShowMe}>{tr('Show me')}</Button>}
        {fix && <Button variant="secondary" onClick={fix.run}>{fix.label}</Button>}
        {accept && (
          <Button variant={accept.done ? 'text' : 'secondary'} aria-pressed={accept.done} onClick={accept.toggle}>
            {accept.done ? tr('Accepted') : tr('Accept')}
          </Button>
        )}
      </Box>
    </Box>
  );
}

const WEEKDAY_NAMES: Record<Weekday, string> = {
  MON: 'Monday', TUE: 'Tuesday', WED: 'Wednesday', THU: 'Thursday', FRI: 'Friday', SAT: 'Saturday', SUN: 'Sunday',
};

/** V31 v1 step 3: the review rhythm in words, for the summary. */
export function rhythmWords(rhythm: ReviewRhythmChoice | null | undefined) {
  if (!rhythm) {
    return tr('No review rhythm chosen yet.');
  }
  const parts = [
    rhythm.daily ? tr('daily check-in') : null,
    rhythm.weeklyDay ? tr('weekly on {day}', { day: tr(WEEKDAY_NAMES[rhythm.weeklyDay]) }) : null,
    rhythm.monthlyDay === LAST_DAY ? tr('monthly on the last day') : rhythm.monthlyDay ? tr('monthly on day {day}', { day: rhythm.monthlyDay }) : null,
    rhythm.quarterly ? tr('quarterly') : null,
  ].filter((part): part is string => part !== null);
  return parts.length ? tr('Reviews: {list}.', { list: parts.join(', ') }) : tr('No reviews chosen.');
}

/**
 * V31 v1 step 3 (DC-FR-51): the whole plan as a tree, dream to goals, steps
 * and tasks, with gaps, helpers and risks; items already saved are marked.
 */
function PlanTree({ content, dream, existingGoals, existingSteps }: {
  content: PlanDraftContent;
  dream?: Dream;
  existingGoals: Goal[];
  existingSteps: VisionStep[];
}) {
  const helpersFor = (key: string) => (content.helpers ?? []).filter((helper) => helper.linkKey === key);
  const saved = <Chip size="small" variant="outlined" label={tr('Already in your plan')} sx={{ ml: 0.5 }} />;
  const date = (value?: string | null) => (value ? ` · ${day(value)}` : '');
  return (
    <Box component="section" aria-label={tr('Your plan')}
      sx={{ p: 1.5, border: 1, borderColor: 'divider', borderRadius: 'var(--style-radius-control)' }}>
      <Typography variant="subtitle2">{dream ? `${tr('Dream')}: ${dream.title}${date(dream.targetDate)}` : tr('Your plan')}</Typography>
      <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
        {content.goals.map((goal) => {
          const savedGoal = goal.existingId != null ? existingGoals.find((item) => item.id === goal.existingId) : undefined;
          return (
            <Typography component="li" variant="body2" key={goal.key} sx={{ mt: 0.5 }}>
              <strong>{goal.title || savedGoal?.title || tr('Untitled')}</strong>{date(goal.targetDate ?? savedGoal?.targetDate)}
              {goal.existingId != null && saved}
              <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
                {goal.steps.map((step) => {
                  const savedStep = step.existingId != null ? existingSteps.find((item) => item.id === step.existingId) : undefined;
                  return (
                    <Typography component="li" variant="body2" key={step.key}>
                      {step.title || savedStep?.title || tr('Untitled')}{date(step.targetDate ?? savedStep?.targetDate)}
                      {step.existingId != null && saved}
                      {acceptedGaps(step).map((gap) => (
                        <Typography variant="body2" color="text.secondary" component="span" sx={{ display: 'block' }} key={gap.key}>
                          {[gapLine(gap), gap.note].filter(Boolean).join(' · ')}
                        </Typography>
                      ))}
                      {helpersFor(step.key).map((helper) => ` · ${tr('Helper')}: ${helper.partnerName || helper.name || helper.role}`).join('')}
                      {step.tasks.length > 0 && (
                        <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
                          {step.tasks.map((task) => (
                            <Typography component="li" variant="body2" key={task.key} color="text.secondary">
                              {task.title || tr('Untitled')}{date(task.dueDate)} · {task.owner || tr('No owner')}
                              {task.status && task.status !== 'NOT_STARTED' ? ` · ${workStatusLabels[task.status]}` : ''}
                            </Typography>
                          ))}
                        </Box>
                      )}
                    </Typography>
                  );
                })}
              </Box>
            </Typography>
          );
        })}
      </Box>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>{rhythmWords(content.reviewRhythm)}</Typography>
    </Box>
  );
}

/** PB-FR-28, PB-FR-29: the plan check on the draft, and its fixes. */
function DraftChecker({ dreamId, token, language, aiReady, saveDraft, onChange }: {
  dreamId: number;
  token: string;
  language: string;
  aiReady: boolean;
  saveDraft: () => Promise<void>;
  onChange: (update: DraftUpdate) => void;
}) {
  const [check, setCheck] = useState<DraftCheck | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [proposals, setProposals] = useState<Record<string, DraftFix>>({});

  const id = (issue: DraftIssue) => `${issue.kind}:${issue.itemKey}`;
  const done = (issue: DraftIssue) => setCheck((current) => current && {
    ...current, issues: current.issues.filter((item) => id(item) !== id(issue)),
  });

  async function run() {
    setBusy('check');
    setError('');
    setProposals({});
    try {
      await saveDraft();
      const result = await checkPlanDraft(token, dreamId, language);
      // V31: the rules show in the plan check list; this panel shows what the AI review found.
      setCheck({ ...result, issues: result.issues.filter((issue) => issue.fromAi) });
    } catch (checkError) {
      setError(checkError instanceof Error ? tr(checkError.message) : tr('Unable to check your draft.'));
    } finally {
      setBusy(null);
    }
  }

  async function askAi(issue: DraftIssue) {
    setBusy(id(issue));
    setError('');
    try {
      await saveDraft();
      const proposal = await fixPlanDraft(token, dreamId, language, { itemKey: issue.itemKey, kind: issue.kind, problem: issue.problem });
      setProposals((current) => ({ ...current, [id(issue)]: proposal }));
    } catch (fixError) {
      setError(fixError instanceof Error ? tr(fixError.message) : tr('AI help is temporarily unavailable.'));
    } finally {
      setBusy(null);
    }
  }

  function apply(issue: DraftIssue, proposal: DraftFix) {
    onChange((current) => applyAiFix(current, proposal));
    done(issue);
  }

  return (
    <Box sx={{ display: 'grid', gap: 1, p: 1.5, border: 1, borderColor: 'divider', borderRadius: 'var(--style-radius-control)' }}>
      <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
        <Button variant="secondary" disabled={busy !== null} onClick={() => void run()}>{tr('Check my draft')}</Button>
        <Typography variant="caption" color="text.secondary">
          {aiReady ? tr('An AI review of vague steps, timing and gaps.') : tr('The AI review is off.')}
        </Typography>
      </Box>
      {busy === 'check' && <Loading />}
      {error && <Alert severity="error">{error}</Alert>}
      {check && !check.aiChecked && aiReady && (
        <Typography variant="caption" color="text.secondary">{tr('The AI review was not available. The plan check above still applies.')}</Typography>
      )}
      {check?.aiChecked && check.issues.length === 0 && <Alert severity="success">{tr('The AI review found nothing to change.')}</Alert>}
      {check?.issues.map((issue) => {
        const proposal = proposals[id(issue)];
        return (
          <Box key={id(issue)} sx={{ borderLeft: 3, borderColor: issue.fromAi ? 'secondary.main' : 'warning.main', pl: 1.5, display: 'grid', gap: 0.5 }}>
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
              {issue.fromAi && <Chip size="small" variant="outlined" label={tr('AI suggestion')} />}
              <Typography variant="body2" sx={{ fontWeight: 600 }}>{issue.itemTitle || tr('Untitled')}</Typography>
            </Box>
            <Typography variant="body2">{tr(issue.problem)}</Typography>
            {issue.fix && <Typography variant="body2" color="text.secondary">{tr(issue.fix)}</Typography>}
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              {issue.fixAction === 'FIX_WITH_AI' && !proposal && (
                <Button variant="secondary" disabled={busy !== null || !aiReady} onClick={() => void askAi(issue)}>{tr('Fix with AI')}</Button>
              )}
            </Box>
            {busy === id(issue) && <Loading />}
            {proposal && <Proposal proposal={proposal} onApply={() => apply(issue, proposal)} onDismiss={() => done(issue)} />}
          </Box>
        );
      })}
      {check && <SuggestionRating key={check.requestId ?? 'none'} token={token} requestId={check.requestId} />}
    </Box>
  );
}

function Proposal({ proposal, onApply, onDismiss }: { proposal: DraftFix; onApply: () => void; onDismiss: () => void }) {
  const change = describeChange(proposal);
  return (
    <Alert severity="info" icon={false}>
      {change ? (
        <Stack spacing={0.5}>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>{change}</Typography>
          {proposal.note && <Typography variant="body2">{proposal.note}</Typography>}
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button onClick={onApply}>{tr('Apply to my draft')}</Button>
            <Button variant="secondary" onClick={onDismiss}>{tr('Keep mine')}</Button>
          </Box>
        </Stack>
      ) : (
        <Typography variant="body2">{tr('No change to suggest. Edit it yourself.')}</Typography>
      )}
    </Alert>
  );
}
