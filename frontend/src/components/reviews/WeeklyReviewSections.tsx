import Box from '@mui/material/Box';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import Stack from '@mui/material/Stack';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { useMemo, useState } from 'react';
import { shortDate } from '../../i18n/formatDate';
import { tr } from '../../i18n/translate';
import type { ReviewPeriod, ReviewPeriodItem } from '../../types/vision';
import type { Verse } from '../../types/growth';
import { workStatusLabels } from '../../utils/enumLabels';
import { Button } from '../common/Button';
import { Disclosure } from '../common/Disclosure';
import { Input } from '../common/Input';
import { DateButton, RowNoteLine } from '../common/RowValue';
import { Textarea } from '../common/Textarea';
import { WeeklyInnerBlockerCheckins, type CheckinAnswers } from '../inner-blockers/WeeklyInnerBlockerCheckins';
import { DILIGENCE_QUESTIONS } from './diligence';
import { NextActionsEditor, recordPath } from './NextActionsEditor';
import { ReviewLink } from './ReviewLink';
import type { LateWork } from './useLateWork';
import type { ReviewTasks } from './useReviewTasks';
import { diligenceAnswered, itemKey, TOP_LIMIT, type TopCandidate, type WeeklyAnswers } from './weeklyReviewModel';

type Update = (patch: Partial<WeeklyAnswers>) => void;

/** V81 FR-81-16: the question asked is the label of the box under it. */
export const SECTION_TITLES = ['What moved', 'What is stuck', 'What I learned', 'Next week\'s top 3', 'Go deeper (optional)'] as const;

function Answer({ label, value, onChange, hint, rows = 3 }: Readonly<{
  label: string; value: string; onChange: (value: string) => void; hint?: string; rows?: number;
}>) {
  return (
    <label className="field-full">
      {label}
      <Textarea value={value} rows={rows} maxLength={3000} onChange={(event) => onChange(event.target.value)} />
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}

function Empty({ children }: Readonly<{ children: string }>) {
  return <Typography variant="body2" color="text.secondary">{children}</Typography>;
}

/** FR-81-09: the week's completed work, ticked; untick to leave an item out. */
export function WhatMovedSection({ period, answers, update }: Readonly<{ period: ReviewPeriod; answers: WeeklyAnswers; update: Update }>) {
  const ticked = new Set(answers.ticked);
  function toggle(item: ReviewPeriodItem, on: boolean) {
    const key = itemKey(item);
    update({ ticked: on ? [...answers.ticked, key] : answers.ticked.filter((value) => value !== key) });
  }
  return (
    <Stack spacing={2}>
      {period.completed.length === 0
        ? <Empty>{tr('Nothing was marked done in your plan this week.')}</Empty>
        : (
          <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }} aria-label={tr('Done this week')}>
            {period.completed.map((item) => (
              <li key={itemKey(item)}>
                <FormControlLabel
                  control={<Checkbox checked={ticked.has(itemKey(item))} onChange={(event) => toggle(item, event.target.checked)} />}
                  label={item.line} />
              </li>
            ))}
          </Box>
        )}
      {period.completed.length > 0 && (
        <Typography variant="body2" color="text.secondary">{tr('Untick anything you do not want in this review.')}</Typography>
      )}
      <Answer label={tr('Anything else that moved?')} value={answers.extraMoved} onChange={(extraMoved) => update({ extraMoved })} />
    </Stack>
  );
}

function stuckWords(item: ReviewPeriodItem) {
  if (item.obstacleId) return tr('Held up by: {reason}', { reason: item.reason ?? '' });
  if (item.reason) return tr('Blocked: {reason}', { reason: item.reason });
  return item.status ? tr(workStatusLabels[item.status]) : '';
}

/** FR-81-10 with V80: the obstacle's next step in the Obstacles page's words; "Open the obstacle" when there is none. */
export function obstacleLinkWords(item: ReviewPeriodItem): string {
  const name = item.nextStepHelperName ?? '';
  switch (item.nextStep) {
    case 'FIND_HELP':
      return tr('Find help');
    case 'ASK':
      return name ? tr('Ask {name}', { name }) : tr('Ask for help');
    case 'WRITE_ANSWER':
      return tr('Write down the answer');
    case 'FOLLOW_UP':
      return name ? tr('Follow up with {name}', { name }) : tr('Follow up');
    case 'WAITING':
      return name ? tr('Waiting on {name}', { name }) : tr('Waiting');
    case 'CLOSE':
      return tr('Close');
    default:
      return tr('Open the obstacle');
  }
}

/** V108 (FR-108-06): the form of a new obstacle, on this task or step, with the reason it is blocked as its title. */
export function nameObstaclePath(item: ReviewPeriodItem, stepOf: (taskId: number) => number | undefined) {
  const params = new URLSearchParams({ create: 'obstacle' });
  const step = item.kind === 'STEP' ? item.id : stepOf(item.id);
  if (item.kind === 'TASK') params.set('taskId', String(item.id));
  if (step) params.set('stepId', String(step));
  if (item.reason) params.set('title', item.reason);
  return `/obstacles?${params.toString()}`;
}

/** V108 (FR-108-05): one late task: a link, New date and Done. Both act at once, with Undo. */
function LateRow({ item, late }: Readonly<{ item: ReviewPeriodItem; late: LateWork }>) {
  const { change } = late;
  const state = late.stateOf(item);
  const done = state.status === 'COMPLETED';
  const moved = state.dueDate !== (item.dueDate ?? null);
  const undo = change.undoOf(item.id);
  return (
    <Box component="li" sx={{ py: 0.5 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', columnGap: 1 }}>
        <Typography variant="body2" component="span" role="status" sx={{ flex: '1 1 220px', minWidth: 0, overflowWrap: 'anywhere' }}>
          <ReviewLink to={recordPath(item.kind, item.id)}>{item.line}</ReviewLink>
          {': '}{done ? tr('Done') : moved ? tr('now due {date}', { date: state.dueDate ? shortDate(state.dueDate) : tr('No date') })
            : tr('was due {date}', { date: item.dueDate ? shortDate(item.dueDate) : '' })}
        </Typography>
        {!done && (
          <>
            <DateButton field={tr('Due date')} title={item.title} date={state.dueDate} completed={false} optional={false} words={tr('New date')}
              onChoose={(date) => void change.change(item.id, 'DATE', date)} phase={change.phase(item.id, 'DATE')} />
            <Button variant="text" onClick={() => void change.change(item.id, 'STATUS', 'COMPLETED')} aria-label={tr('Done: {title}', { title: item.title })}>
              {tr('Done')}
            </Button>
          </>
        )}
        {(done || moved) && undo && (
          <Button variant="text" onClick={undo} aria-label={tr('Undo: {title}', { title: item.title })}>{tr('Undo')}</Button>
        )}
      </Box>
      <RowNoteLine note={change.note(item.id)} onClose={() => change.dismiss(item.id)} />
    </Box>
  );
}

/** FR-81-10: work stuck and late today, and requests still waiting, each with its next step in words. */
export function WhatIsStuckSection({ period, answers, update, live, late, stepOf }: Readonly<{
  period: ReviewPeriod; answers: WeeklyAnswers; update: Update; live: boolean;
  late: LateWork;
  /** The step a task is under, to name an obstacle on it. */
  stepOf: (taskId: number) => number | undefined;
}>) {
  const nothing = period.stuck.length === 0 && period.overdue.length === 0 && period.waitingRequests.length === 0;
  return (
    <Stack spacing={2}>
      {!live && (
        <Typography variant="body2" color="text.secondary">
          {tr('This review is finished. What was stuck is kept as you wrote it then.')}
        </Typography>
      )}
      {live && nothing && <Empty>{tr('Nothing is blocked, late or waiting for a reply.')}</Empty>}
      {live && period.stuck.length > 0 && (
        <section aria-label={tr('Stuck')}>
          <Typography variant="subtitle2" component="h4">{tr('Stuck')}</Typography>
          <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
            {period.stuck.map((item) => (
              <li key={itemKey(item)}>
                {item.line}: {stuckWords(item)}
                {' '}
                {item.obstacleId
                  ? <ReviewLink to={`/obstacles?edit=${item.obstacleId}`}>{obstacleLinkWords(item)}</ReviewLink>
                  : <ReviewLink to={nameObstaclePath(item, stepOf)}>{tr('Name the obstacle')}</ReviewLink>}
              </li>
            ))}
          </Box>
        </section>
      )}
      {live && period.overdue.length > 0 && (
        <section aria-label={tr('Late')}>
          <Typography variant="subtitle2" component="h4">{tr('Late')}</Typography>
          <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
            {period.overdue.map((item) => <LateRow key={itemKey(item)} item={item} late={late} />)}
          </Box>
          {late.change.dialogs}
        </section>
      )}
      {live && period.waitingRequests.length > 0 && (
        <section aria-label={tr('Waiting for a reply')}>
          <Typography variant="subtitle2" component="h4">{tr('Waiting for a reply')}</Typography>
          <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
            {period.waitingRequests.map((request) => {
              const name = request.partnerName ?? tr('your partner');
              return (
                <li key={request.id}>
                  {request.subject ? `${request.subject}: ` : ''}
                  {request.followUpDue
                    ? <ReviewLink to={`/communication?open=${request.id}&openKind=message`}>{tr('Follow up with {name}', { name })}</ReviewLink>
                    : request.followUpDate
                      ? tr('Waiting for {name} until {date}', { name, date: request.followUpDate })
                      : tr('Waiting for {name}', { name })}
                </li>
              );
            })}
          </Box>
        </section>
      )}
      <Answer label={tr('What is in the way?')} value={answers.inTheWay} onChange={(inTheWay) => update({ inTheWay })} />
    </Stack>
  );
}

/** FR-81-11: one box, saved as Lessons Learned. */
export function WhatILearnedSection({ answers, update }: Readonly<{ answers: WeeklyAnswers; update: Update }>) {
  return (
    <Answer label={tr('What would you do differently?')} value={answers.lessons} rows={4}
      onChange={(lessons) => update({ lessons })} />
  );
}

/** FR-81-12: next week's top three, chosen from open work; Next actions and, on Sunday, next week's focus. */
export function TopThreeSection({ answers, update, candidates, sundayOpen, tasks }: Readonly<{
  answers: WeeklyAnswers; update: Update; candidates: TopCandidate[] | null; sundayOpen: boolean;
  /** V108: the tasks made from the next actions, and the way to make one. */
  tasks: ReviewTasks;
}>) {
  const [search, setSearch] = useState('');
  const chosen = new Set(answers.top.map(itemKey));
  const full = answers.top.length >= TOP_LIMIT;
  const shown = useMemo(() => {
    const words = search.trim().toLowerCase();
    const open = (candidates ?? []).filter((item) => !chosen.has(itemKey(item)));
    return (words ? open.filter((item) => `${item.code ?? ''} ${item.title}`.toLowerCase().includes(words)) : open).slice(0, 8);
    // chosen is rebuilt each render from answers.top.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [candidates, search, answers.top]);
  return (
    <Stack spacing={2}>
      <Typography variant="body2">{tr('{count} of 3 chosen', { count: answers.top.length })}</Typography>
      {answers.top.length > 0 && (
        <Box component="ol" sx={{ m: 0, pl: 2.5 }} aria-label={tr('Your top 3')}>
          {answers.top.map((item) => (
            <li key={itemKey(item)}>
              {item.code ? `${item.code} ` : ''}{item.title}{item.done ? ` (${tr('Done')})` : ''}{' '}
              <Button variant="text" onClick={() => update({ top: answers.top.filter((other) => itemKey(other) !== itemKey(item)) })}
                aria-label={tr('Remove {title}', { title: item.title })}>
                {tr('Remove')}
              </Button>
            </li>
          ))}
        </Box>
      )}
      {!full && (
        <>
          <label className="field-full">
            {tr('Find a task or step')}
            <Input value={search} onChange={(event) => setSearch(event.target.value)} />
          </label>
          {candidates === null && <Empty>{tr('Loading your open work…')}</Empty>}
          {candidates !== null && shown.length === 0 && <Empty>{tr('No open tasks or steps match.')}</Empty>}
          <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }} aria-label={tr('Open work')}>
            {shown.map((item) => (
              <li key={itemKey(item)}>
                <Button variant="text" onClick={() => update({ top: [...answers.top, item] })}>
                  {tr('Choose')}
                </Button>{' '}
                {item.code ? `${item.code} ` : ''}{item.title}
                <Typography component="span" variant="body2" color="text.secondary">
                  {item.overdue ? ` · ${tr('Late')}` : item.dueSoon ? ` · ${tr('Due {date}', { date: item.due ?? '' })}` : ''}
                </Typography>
              </li>
            ))}
          </Box>
        </>
      )}
      {full && <Typography variant="body2" color="text.secondary">{tr('Remove one to choose another.')}</Typography>}
      <NextActionsEditor label={tr('Next actions (optional)')} value={answers.nextActions} onChange={(nextActions) => update({ nextActions })}
        made={tasks.made} onMake={(line) => void tasks.start(line)} undoOf={tasks.undoOf}
        top={{
          full,
          chosen: (item) => chosen.has(`${item.kind}:${item.recordId}`),
          choose: (item) => update({ top: [...answers.top, { kind: item.kind, id: item.recordId, code: item.code, title: item.title }] }),
        }} />
      {sundayOpen && (
        <Answer label={tr('Next week\'s focus')} value={answers.nextWeekFocus} onChange={(nextWeekFocus) => update({ nextWeekFocus })}
          hint={tr('One sentence to carry into the week.')} />
      )}
    </Stack>
  );
}

export type DeeperAnswers = Pick<WeeklyAnswers, 'diligence' | 'diligenceNote' | 'gratitude'> & { topVerseId?: string };

/**
 * FR-81-13 / FR-81-21: the optional parts, each folded with one line on why.
 * The monthly review leaves out the verse and the inner blocker check-ins.
 */
export function GoDeeperSection({ token, reviewId, answers, update, verses = [], sundayOpen = false, checkins, onCheckins }: Readonly<{
  token: string; reviewId: number | null; answers: DeeperAnswers; update: (patch: Partial<DeeperAnswers>) => void;
  verses?: Verse[]; sundayOpen?: boolean; checkins?: CheckinAnswers; onCheckins?: (answers: CheckinAnswers) => void;
}>) {
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const toggle = (key: string) => (next: boolean) => setOpen((current) => ({ ...current, [key]: next }));
  const answered = diligenceAnswered(answers);
  return (
    <Stack spacing={1}>
      <Typography variant="body2" color="text.secondary">{tr('All of these are optional. Finish the review whenever you are ready.')}</Typography>
      <Disclosure label={tr('Diligence checkup')} open={Boolean(open.diligence)} onToggle={toggle('diligence')}
        hint={tr('Ten yes or no questions on how you worked, not only what you did.')}>
        <p>
          {tr('Answer all ten, or leave the whole checkup empty to skip it.')}
          {answered > 0 && answered < DILIGENCE_QUESTIONS.length && (
            <> <span className="field-hint">{tr('{answered} of {total} answered so far', { answered, total: DILIGENCE_QUESTIONS.length })}</span></>
          )}
        </p>
        {DILIGENCE_QUESTIONS.map((question) => (
          <div className="diligence-row" key={question.key}>
            <span>{tr(question.label)}</span>
            <ToggleButtonGroup size="small" exclusive aria-label={tr(question.label)}
              value={answers.diligence[question.key] === null ? null : answers.diligence[question.key] ? 'yes' : 'no'}
              onChange={(_event, value) => update({ diligence: { ...answers.diligence, [question.key]: value === null ? null : value === 'yes' } })}>
              <ToggleButton value="yes">{tr('Yes')}</ToggleButton>
              <ToggleButton value="no">{tr('No')}</ToggleButton>
            </ToggleButtonGroup>
          </div>
        ))}
        <Answer label={tr('Checkup note')} value={answers.diligenceNote} onChange={(diligenceNote) => update({ diligenceNote })} />
      </Disclosure>
      <Disclosure label={tr('Something you are grateful for')} open={Boolean(open.gratitude)} onToggle={toggle('gratitude')}
        hint={tr('Adds a line to your gratitude list when you finish.')}>
        <Answer label={tr('What\'s something you\'re grateful for this period?')} value={answers.gratitude}
          onChange={(gratitude) => update({ gratitude })} />
      </Disclosure>
      {sundayOpen && verses.length > 0 && (
        <Disclosure label={tr('Top verse of the week')} open={Boolean(open.verse)} onToggle={toggle('verse')}
          hint={tr('The verse that helped most this week.')}>
          <RadioGroup aria-label={tr('Top verse of the week')} value={answers.topVerseId || '0'}
            onChange={(event) => update({ topVerseId: event.target.value === '0' ? '' : event.target.value })}>
            <FormControlLabel value="0" control={<Radio />} label={tr('None')} />
            {verses.map((verse) => (
              <FormControlLabel key={verse.id} value={String(verse.id)} control={<Radio />} label={`${verse.reference}: ${verse.ownWords}`} />
            ))}
          </RadioGroup>
        </Disclosure>
      )}
      {checkins && onCheckins && (
        <Disclosure label={tr('Inner blockers')} open={Boolean(open.inner)} onToggle={toggle('inner')}
          hint={tr('A quick check on the fears and habits you are working on.')}>
          <WeeklyInnerBlockerCheckins token={token} reviewId={reviewId} value={checkins} onChange={onCheckins} />
        </Disclosure>
      )}
    </Stack>
  );
}
