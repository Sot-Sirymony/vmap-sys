import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { useMemo, useState } from 'react';
import { tr } from '../../i18n/translate';
import type { DreamDecision, ReviewPeriod } from '../../types/vision';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { Textarea } from '../common/Textarea';
import {
  DECISION_LABELS, type DecisionAnswer, type MonthlyAnswers, type ReviewDream, type StreamlineCandidate,
} from './monthlyReviewModel';
import { NextActionsEditor } from './NextActionsEditor';
import { ReviewLink } from './ReviewLink';
import type { ReviewTasks } from './useReviewTasks';

type Update = (patch: Partial<MonthlyAnswers>) => void;

/** V81 FR-81-17 to FR-81-21: the monthly review's sections. */
export const MONTHLY_SECTION_TITLES = ['Your dreams', 'What is missing', 'Streamline', 'Go deeper (optional)'] as const;

const DECISIONS: DreamDecision[] = ['KEEP', 'REVISE', 'PAUSE'];

export const DECISION_HINTS: Record<DreamDecision, string> = {
  KEEP: 'Nothing changes on the dream.',
  REVISE: 'You can change the dream when you finish.',
  PAUSE: 'The dream is set to Paused when you finish.',
};

function Empty({ children }: Readonly<{ children: string }>) {
  return <Typography variant="body2" color="text.secondary">{children}</Typography>;
}

/**
 * FR-81-18 (D-81-4): each active dream with Keep, Revise or Pause and a note.
 * Pause asks first; it acts on the dream only when the review is finished.
 */
export function YourDreamsSection({ dreams, answers, update, onPause, onAddDream }: Readonly<{
  dreams: ReviewDream[]; answers: MonthlyAnswers; update: Update;
  /** Asks before choosing Pause for a dream. */
  onPause: (dream: ReviewDream) => void;
  onAddDream: () => void;
}>) {
  function set(dream: ReviewDream, patch: Partial<DecisionAnswer>) {
    const current = answers.decisions[dream.id] ?? { decision: null, note: '' };
    update({ decisions: { ...answers.decisions, [dream.id]: { ...current, ...patch } } });
  }
  function choose(dream: ReviewDream, decision: DreamDecision | null) {
    if (decision === 'PAUSE' && answers.decisions[dream.id]?.decision !== 'PAUSE') {
      onPause(dream);
      return;
    }
    set(dream, { decision });
  }
  return (
    <Stack spacing={2}>
      <Typography variant="body2" color="text.secondary">{tr('Is each dream still the right one? Choose what to do with it this month.')}</Typography>
      {dreams.length === 0
        ? <Empty>{tr('You have no active dreams.')}</Empty>
        : (
          <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }} aria-label={tr('Your dreams')}>
            {dreams.map((dream) => {
              const answer = answers.decisions[dream.id];
              const label = `${dream.code} ${dream.title}`;
              return (
                <Box component="li" key={dream.id} sx={{ py: 1.5, borderTop: '1px solid var(--divider)' }}>
                  <Typography variant="body1" sx={{ fontWeight: 600 }}>{label}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    {tr('{percent}% done', { percent: dream.progress })}
                    {dream.status === 'PAUSED' ? ` · ${tr('Paused')}` : ''}
                  </Typography>
                  <ToggleButtonGroup size="small" exclusive sx={{ mt: 1 }} aria-label={tr('What to do with {dream}', { dream: label })}
                    value={answer?.decision ?? null} onChange={(_event, value: DreamDecision | null) => choose(dream, value)}>
                    {DECISIONS.map((decision) => (
                      <ToggleButton key={decision} value={decision}>{tr(DECISION_LABELS[decision])}</ToggleButton>
                    ))}
                  </ToggleButtonGroup>
                  {answer?.decision && (
                    <>
                      <Typography variant="body2" sx={{ mt: 0.5 }}>{tr(DECISION_HINTS[answer.decision])}</Typography>
                      <label className="field-full">
                        {tr('Note (optional)')}
                        <Input value={answer.note} maxLength={500} onChange={(event) => set(dream, { note: event.target.value })} />
                      </label>
                    </>
                  )}
                </Box>
              );
            })}
          </Box>
        )}
      <div>
        <Button variant="text" onClick={onAddDream}>{tr('Add a new dream')}</Button>
      </div>
    </Stack>
  );
}

/** FR-81-19: what the plan shows is needed and has no source yet, each with a link to add one. */
export function WhatIsMissingSection({ period, answers, update, live, tasks }: Readonly<{
  period: ReviewPeriod; answers: MonthlyAnswers; update: Update; live: boolean; tasks: ReviewTasks;
}>) {
  const missing = live ? period.missing ?? [] : [];
  return (
    <Stack spacing={2}>
      {live && (missing.length === 0
        ? <Empty>{tr('Every important gap has a way to cover it, and every open obstacle has a helper.')}</Empty>
        : (
          <Box component="ul" sx={{ m: 0, pl: 2.5 }} aria-label={tr('Missing partners and resources')}>
            {missing.map((item) => (
              <li key={`${item.kind}:${item.id}`}>
                <Typography variant="body2" component="span">
                  {item.kind === 'GAP'
                    ? tr('{title}: an important gap for {dream} with no way to cover it.', { title: item.title, dream: item.dreamTitle ?? '' })
                    : tr('{title}: an open obstacle with no helper.', { title: item.title })}
                  {' '}
                  {item.kind === 'GAP'
                    ? <ReviewLink to={`/strengths?dreamId=${item.dreamId}`}>{tr('Cover it')}</ReviewLink>
                    : <ReviewLink to={`/obstacles?edit=${item.id}`}>{tr('Add a helper')}</ReviewLink>}
                </Typography>
              </li>
            ))}
          </Box>
        ))}
      <div className="field-full">
        <label htmlFor="monthly-else-missing">{tr('What else is missing?')}</label>
        <Textarea id="monthly-else-missing" value={answers.elseMissing} rows={3} maxLength={3000} aria-describedby="monthly-else-missing-hint"
          onChange={(event) => update({ elseMissing: event.target.value })} />
        <span className="field-hint" id="monthly-else-missing-hint">{tr('A partner, a skill, a tool or money this month showed you need.')}</span>
      </div>
      <NextActionsEditor label={tr('Next actions (optional)')} value={answers.nextActions} onChange={(nextActions) => update({ nextActions })}
        made={tasks.made} onMake={(line) => void tasks.start(line)} undoOf={tasks.undoOf} />
    </Stack>
  );
}

/** FR-81-20: one goal or step to streamline; its Streamline review starts after the monthly review is finished. */
export function StreamlineSection({ answers, update, candidates }: Readonly<{
  answers: MonthlyAnswers; update: Update; candidates: StreamlineCandidate[] | null;
}>) {
  const [query, setQuery] = useState('');
  const shown = useMemo(() => {
    const words = query.trim().toLowerCase();
    return (candidates ?? []).filter((item) => !words || item.line.toLowerCase().includes(words)).slice(0, 8);
  }, [candidates, query]);
  return (
    <Stack spacing={2}>
      <Typography variant="body1">{tr('Which goal or step should you streamline this month?')}</Typography>
      <Typography variant="body2" color="text.secondary">
        {tr('A Streamline review looks for a simpler, faster way to reach it. It starts after you finish this review.')}
      </Typography>
      {answers.streamline
        ? (
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 1 }}>
            <Typography variant="body2">{tr('Chosen: {item}', { item: answers.streamline })}</Typography>
            <Button variant="text" onClick={() => update({ streamline: '' })}>{tr('Remove')}</Button>
          </Stack>
        )
        : <Typography variant="body2">{tr('Nothing chosen. Leave it empty to skip this month.')}</Typography>}
      <TextField size="small" label={tr('Find a goal or step')} value={query} onChange={(event) => setQuery(event.target.value)} />
      {candidates !== null && shown.length === 0 && <Empty>{tr('No open goals or steps match.')}</Empty>}
      {shown.length > 0 && (
        <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }} aria-label={tr('Open goals and steps')}>
          {shown.map((item) => (
            <li key={item.line}>
              <Button variant="text" onClick={() => update({ streamline: item.line })} disabled={answers.streamline === item.line}
                aria-label={tr('Choose {item}', { item: item.line })}>
                {tr('Choose')}
              </Button>
              {' '}
              <Typography variant="body2" component="span">{item.label} {item.line}</Typography>
            </li>
          ))}
        </Box>
      )}
    </Stack>
  );
}
